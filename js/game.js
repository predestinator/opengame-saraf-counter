// Saraf Counter: screens, drawing and input. Rules live in rules.js.
(function () {
  'use strict';

  const S = window.Saraf;
  const Snd = window.SarafSound;
  const Art = window.SarafArt;
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  const W = 1280, H = 720;

  const C = {
    wall: '#e6c79a', wallDark: '#d4ad7c', wood: '#6b3f22', woodDark: '#4a2a16', woodLight: '#8a5630',
    brass: '#c9973f', brassLight: '#f0cd7a', brassDark: '#8a6420',
    paper: '#f7eedb', paperDark: '#e6d6b6', ink: '#2c1d12', inkSoft: '#5d4633',
    red: '#9e2f24', green: '#2f6b45', teal: '#1f5a55', cream: '#fbf4e4', gold: '#e8b93c',
    stone: '#1d1c1b', shadow: 'rgba(40, 20, 8, 0.25)'
  };
  const FONT = '"Noto Sans Devanagari", "Nirmala UI", sans-serif';
  const SERIF = '"Noto Serif Devanagari", "Noto Sans Devanagari", serif';

  let g = null;
  let screen = 'title';
  let buttons = [];
  let mouse = { x: -1, y: -1 };
  let offer = 0;
  let paused = false;
  let help = false;
  let confirmNew = false;
  let toast = null;
  let anim = { t: 0, customerIn: 1, shutter: 0, scaleSwing: 0 };
  let lastTs = 0;
  let speech = '';
  let billShown = true;
  const particles = [];
  // Timestamps for tool animations, tied to the customer they belong to.
  const fx = { piece: null, scaleAt: null, stoneAt: null, acidAt: null };
  let shakeUntil = 0;
  let cashShown = null;
  let cashFloat = null;

  // ---------- helpers ----------

  function font(size, weight, family) {
    ctx.font = (weight || 500) + ' ' + size + 'px ' + (family || FONT);
  }

  function text(str, x, y, size, color, align, weight, family) {
    font(size, weight, family);
    ctx.fillStyle = color || C.ink;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function wrap(str, x, y, maxW, lh, size, color, align, weight) {
    font(size, weight);
    const words = String(str).split(' ');
    let line = '';
    let yy = y;
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        text(line, x, yy, size, color, align, weight);
        line = w;
        yy += lh;
      } else line = test;
    }
    if (line) text(line, x, yy, size, color, align, weight);
    return yy;
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function panel(x, y, w, h, fill, stroke, r) {
    rr(x, y, w, h, r == null ? 10 : r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  }

  function button(id, x, y, w, h, label, opts = {}) {
    const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
    const disabled = !!opts.disabled;
    const base = opts.color || C.teal;
    ctx.save();
    ctx.shadowColor = C.shadow;
    ctx.shadowBlur = hover && !disabled ? 10 : 4;
    ctx.shadowOffsetY = 2;
    panel(x, y, w, h, disabled ? '#b9a88e' : (hover ? lighten(base) : base), null, 8);
    ctx.restore();
    if (opts.key) {
      panel(x + 8, y + h / 2 - 11, 22, 22, 'rgba(255,255,255,0.22)', null, 4);
      text(opts.key, x + 19, y + h / 2 + 5, 13, '#fff', 'center', 700);
    }
    text(label, x + w / 2 + (opts.key ? 10 : 0), y + h / 2 + (opts.sub ? -2 : 6), opts.size || 18, disabled ? '#6d5f4d' : '#fff', 'center', 700);
    if (opts.sub) text(opts.sub, x + w / 2 + (opts.key ? 10 : 0), y + h / 2 + 16, 12, disabled ? '#6d5f4d' : 'rgba(255,255,255,0.85)', 'center', 500);
    if (!disabled) buttons.push({ id, x, y, w, h });
  }

  function lighten(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, (n >> 16) + 24), gg = Math.min(255, ((n >> 8) & 255) + 24), b = Math.min(255, (n & 255) + 24);
    return 'rgb(' + r + ',' + gg + ',' + b + ')';
  }

  function dev(s) { return S.devDigits(s); }
  const inr = S.inr;

  function showToast(msg, color) {
    toast = { msg, color: color || C.ink, until: anim.t + 2.6 };
  }

  function save() { if (g) S.save(g); }

  // ---------- background ----------

  function background() {
    Art.drawShop(ctx, anim.t);
  }

  function rateBoard(x, y, rate) {
    ctx.save();
    panel(x, y, 300, 150, '#1f3b34', C.brass, 6);
    ctx.strokeStyle = C.brassLight; ctx.lineWidth = 1;
    rr(x + 6, y + 6, 288, 138, 4); ctx.stroke();
    text('आजचा भाव', x + 150, y + 36, 26, C.brassLight, 'center', 700, SERIF);
    text('सोने २४ कॅरेट, १० ग्रॅम', x + 150, y + 64, 16, '#e9dcb8', 'center', 500);
    text(dev(inr(rate)), x + 150, y + 108, 38, '#fff3cf', 'center', 700);
    text('२२ कॅरेट  ' + dev(inr(Math.round(rate * 22 / 24))), x + 150, y + 134, 16, '#e9dcb8', 'center', 500);
    ctx.restore();
  }

  // ---------- people and pieces ----------

  function customerLeaving(c) {
    return g.phase === 'reaction' && ['refused', 'walked', 'impatient'].includes(c.outcome);
  }

  // ---------- tools on the counter ----------


  function since(at) {
    return at == null ? null : anim.t - at;
  }

  // ---------- top bar ----------

  function topBar() {
    ctx.fillStyle = 'rgba(44, 26, 14, 0.92)';
    ctx.fillRect(0, 0, W, 50);
    text('सराफ काउंटर', 20, 34, 24, C.brassLight, 'left', 700, SERIF);
    text('Saraf Counter', 160, 33, 16, '#d8c39c', 'left', 500);
    if (g) {
      const d = g.dayState;
      text('Day ' + g.day + ' of 7', 330, 32, 18, '#f4e7cc', 'left', 600);
      if (d && (g.phase === 'counter' || g.phase === 'reaction')) text(S.clock(d.time), 440, 32, 18, '#f4e7cc', 'left', 600);
      if (cashShown == null) cashShown = g.cash;
      cashShown += (g.cash - cashShown) * 0.12;
      if (Math.abs(g.cash - cashShown) < 1) cashShown = g.cash;
      const counting = cashShown !== g.cash;
      text('Cash ' + inr(Math.round(cashShown)), 560, 32, 18, counting ? '#ffe08a' : '#f4e7cc', 'left', counting ? 800 : 600);
      if (cashFloat && screen === 'counter' && anim.t - cashFloat.at < 1.6) {
        const age = anim.t - cashFloat.at;
        ctx.globalAlpha = 1 - age / 1.6;
        text(inr(cashFloat.amount), 600, 62 - age * 14, 16, '#ffb0a0', 'left', 700);
        ctx.globalAlpha = 1;
      }
      text('Reputation', 760, 32, 16, '#d8c39c', 'left', 500);
      panel(850, 18, 150, 14, '#3b2a1c', null, 7);
      const rc = g.rep >= 60 ? '#6fbf73' : g.rep >= 35 ? '#e0b34a' : '#d1604f';
      panel(850, 18, Math.max(8, 150 * g.rep / 100), 14, rc, null, 7);
      text(String(Math.round(g.rep)), 1010, 32, 16, '#f4e7cc', 'left', 600);
    }
    button('help', 1090, 9, 60, 32, 'Help', { color: '#5a4330', size: 15 });
    button('mute', 1158, 9, 50, 32, Snd.muted ? 'Muted' : 'Sound', { color: '#5a4330', size: 13 });
    button('pause', 1216, 9, 54, 32, 'Menu', { color: '#5a4330', size: 14 });
  }

  // ---------- screens ----------

  function drawTitle() {
    background();
    ctx.fillStyle = 'rgba(40, 22, 10, 0.35)';
    ctx.fillRect(0, 0, W, H);
    panel(340, 110, 600, 500, 'rgba(251, 244, 228, 0.96)', C.brass, 14);
    text('सराफ काउंटर', 640, 200, 64, C.woodDark, 'center', 800, SERIF);
    text('Saraf Counter', 640, 245, 30, C.red, 'center', 700);
    wrap('Seven market days at a jewellery counter in Saraf Bazar before the weddings start. Weigh, test, read the bill, and name your price.',
      640, 295, 500, 26, 18, C.inkSoft, 'center', 500);
    const saved = S.load();
    let y = 370;
    if (saved && saved.phase !== 'season') {
      button('continue', 470, y, 340, 52, 'Continue, day ' + saved.day, { color: C.green });
      y += 66;
    }
    button('new', 470, y, 340, 52, saved ? 'New season' : 'Open the shop', { color: C.red });
    y += 66;
    button('howto', 470, y, 340, 48, 'How to play', { color: C.teal });
    text('Mouse or keyboard. Press H for help.', 640, 585, 14, C.inkSoft, 'center', 500);

    if (confirmNew) {
      ctx.fillStyle = 'rgba(20,10,5,0.55)';
      ctx.fillRect(0, 0, W, H);
      panel(400, 250, 480, 200, C.cream, C.brass, 12);
      text('Start a new season?', 640, 305, 26, C.ink, 'center', 700);
      text('The saved season will be replaced.', 640, 338, 17, C.inkSoft, 'center', 500);
      button('newyes', 440, 370, 180, 48, 'Start new', { color: C.red });
      button('newno', 660, 370, 180, 48, 'Keep save', { color: C.teal });
    }
  }

  function drawMorning() {
    background();
    topBar();
    const rate = S.RATES[g.day - 1];
    rateBoard(490, 80, rate);
    panel(300, 255, 680, 400, 'rgba(251, 244, 228, 0.97)', C.brass, 12);
    text('Day ' + g.day + (g.day === 7 ? ', the last day before the weddings' : ''), 640, 300, 28, C.woodDark, 'center', 700);
    const prev = S.RATES[g.day - 2];
    if (prev) {
      const diff = rate - prev;
      text('Yesterday ' + inr(prev) + ', ' + (diff >= 0 ? 'up ' : 'down ') + inr(Math.abs(diff)), 640, 330, 16, C.inkSoft, 'center', 500);
    } else {
      text('The shutter goes up at 10 am.', 640, 330, 16, C.inkSoft, 'center', 500);
    }

    text('Your buying margin', 640, 372, 20, C.ink, 'center', 700);
    text(g.margin + '%', 640, 420, 44, C.red, 'center', 800);
    button('margin-', 420, 385, 54, 48, '-', { color: C.woodLight, size: 28 });
    button('margin+', 806, 385, 54, 48, '+', { color: C.woodLight, size: 28 });
    // slider
    const sx = 400, sw = 480, sy = 450;
    panel(sx, sy, sw, 8, '#d8c39c', null, 4);
    panel(sx, sy, sw * (g.margin - 2) / 16, 8, C.brass, null, 4);
    ctx.fillStyle = C.woodDark;
    ctx.beginPath(); ctx.arc(sx + sw * (g.margin - 2) / 16, sy + 4, 12, 0, Math.PI * 2); ctx.fill();
    buttons.push({ id: 'slider', x: sx - 12, y: sy - 16, w: sw + 24, h: 40 });
    text('2%', sx, sy + 36, 13, C.inkSoft, 'center');
    text('18%', sx + sw, sy + 36, 13, C.inkSoft, 'center');

    const offerPct = 100 - g.margin;
    wrap('At ' + g.margin + '% you offer about ' + offerPct + '% of the gold value. A thin margin keeps people happy and brings regulars back. A fat margin earns more on each piece, but more customers walk to the next shop.',
      640, 515, 600, 22, 15, C.inkSoft, 'center', 500);
    text('About ' + S.customersForDay(g.day) + ' customers are expected today.', 640, 580, 15, C.inkSoft, 'center', 500);
    button('open', 500, 595, 280, 48, 'Open the shutter', { color: C.green });

    if (g.day === 1 && !g.tutorialDone) tutorialCard(morningTip());
  }

  function morningTip() {
    return { title: 'पहिला दिवस, day 1', body: 'This is today\'s gold rate. Pick a buying margin with the slider or the arrow keys, then open the shutter. 8% is a fair place to start.' };
  }

  function tutorialCard(tip) {
    if (!tip) return;
    panel(940, 232, 300, 170, 'rgba(31, 59, 52, 0.96)', C.brassLight, 10);
    text(tip.title, 956, 260, 17, C.brassLight, 'left', 700);
    wrap(tip.body, 956, 286, 270, 20, 14, '#f4ecd8', 'left', 500);
  }

  function counterTip() {
    const d = g.dayState;
    if (!d.tutorial) return null;
    const c = d.current;
    if (d.idx === 0) {
      if (!c.tests.scale) return { title: 'Weigh it', body: 'Click the brass scale, or press 1. Every test costs minutes, and the clock runs only when you do something.' };
      if (!c.tests.stone) return { title: 'Check purity', body: 'Rub the piece on the touchstone, or press 2. The streak colour tells you the karat.' };
      return { title: 'Make an offer', body: 'Your notebook shows the gold value. The offer box starts at your margin below it. Press C to offer, A to pay their asking price, R to refuse.' };
    }
    if (d.idx === 1) return { title: 'The bill', body: 'Some customers bring the bill from when they bought the piece. Press 4 to read it. Bills list making charges, which old gold does not get back.' };
    if (d.idx === 2) return { title: 'Not everything is gold', body: 'A bright piece can be brass under gold plating. The touchstone streak shows it. Acid (3) gives a closer karat reading.' };
    return { title: 'On your own now', body: 'Watch each customer\'s patience bar. If it runs out they leave. Close is at 6 pm.' };
  }

  function drawCounter() {
    background();
    const d = g.dayState;
    const c = d.current;
    rateBoard(940, 66, d.rate);

    // queue outside
    const waiting = d.queue.length - d.idx - 1;
    const queueLabel = waiting > 0 ? waiting + ' waiting outside' : 'Nobody else waiting';
    panel(16, 70, 150, 24, 'rgba(251, 244, 228, 0.85)', null, 12);
    text(queueLabel, 91, 87, 14, C.inkSoft, 'center', 600);

    if (c) {
      Art.drawCustomer(ctx, c, 330, 440, anim.customerIn, anim.t, customerLeaving(c));
      // name plate and speech
      panel(240, 408, 180, 28, 'rgba(251, 244, 228, 0.92)', null, 6);
      text(c.name + (c.regular ? '  (regular)' : ''), 330, 428, 16, C.ink, 'center', 700);
      speechBubble(c);

      const reveal = Object.assign({}, c.tests.loupe, c.tests.back && c.tests.back.stones ? { stones: c.tests.back.stones } : {});
      Art.drawPiece(ctx, c.piece, 470, 478, 1, reveal);
      text(S.PIECES[c.piece.kind].mr + ' ' + S.PIECES[c.piece.kind].en, 470, 538, 15, '#f0dcb4', 'center', 600);

      if (c.hasBill) {
        Art.drawBillPaper(ctx, 622, 486, 64, 42, -0.08);
        text('बिल', 622, 494, 14, C.inkSoft, 'center', 700);
      }
    }

    const precise = g.upgrades.includes('scale');
    const samePiece = c && fx.piece === c.id;
    Art.drawDisplayCase(ctx, 862, 462, 112, 52);
    Art.drawScale(ctx, 150, 520, c && c.tests.scale ? c.tests.scale.reading : null, precise, samePiece ? since(fx.scaleAt) : null, anim.t);
    const stone = c && c.tests.stone;
    Art.drawTouchstone(ctx, 770, 500, stone ? Art.streakColor(stone.karat) : null, stone && stone.plated,
      samePiece && fx.stoneAt != null ? since(fx.stoneAt) / 0.6 : 1);
    Art.drawAcidBottle(ctx, 838, 512, samePiece ? since(fx.acidAt) : null);
    if (g.upgrades.includes('loupe')) Art.drawLoupe(ctx, 690, 510);
    if (g.upgrades.includes('apprentice')) drawApprentice();

    drawTools(c);
    drawNotebook(c);
    drawDeal(c);
    drawPatience(c);
    topBar();

    if (c && c.tests.bill && billShown) drawBill(c);

    if (g.phase === 'reaction') drawReaction();
    else if (!(c && c.tests.bill && billShown)) tutorialCard(counterTip());
  }

  function drawApprentice() {
    const x = 1212, base = 440;
    ctx.fillStyle = '#3d6b8a';
    ctx.beginPath();
    ctx.moveTo(x - 34, base);
    ctx.quadraticCurveTo(x - 30, base - 62, x - 14, base - 70);
    ctx.lineTo(x + 14, base - 70);
    ctx.quadraticCurveTo(x + 30, base - 62, x + 34, base);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b97a4e';
    ctx.fillRect(x - 7, base - 82, 14, 14);
    ctx.beginPath(); ctx.ellipse(x, base - 98, 21, 25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#221812';
    ctx.beginPath(); ctx.ellipse(x, base - 108, 22, 17, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b120c';
    ctx.beginPath(); ctx.arc(x - 8, base - 98, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 8, base - 98, 2.2, 0, Math.PI * 2); ctx.fill();
    text('apprentice', x, base - 140, 12, C.inkSoft, 'center', 600);
  }

  function speechBubble(c) {
    const msg = speech || c.line;
    panel(70, 90, 520, 96, 'rgba(255, 252, 244, 0.97)', '#c9a877', 12);
    ctx.fillStyle = 'rgba(255, 252, 244, 0.97)';
    ctx.beginPath(); ctx.moveTo(300, 186); ctx.lineTo(330, 214); ctx.lineTo(345, 186); ctx.closePath(); ctx.fill();
    wrap(msg, 90, 124, 480, 24, 17, C.ink, 'left', 500);
    text('Asks ' + inr(c.ask), 570, 172, 18, C.red, 'right', 700);
  }

  function drawPatience(c) {
    if (!c) return;
    const left = Math.max(0, S.patienceLeft(c));
    const frac = left / c.patience;
    text('Patience', 300, 486, 12, '#f4e7cc', 'left', 600);
    panel(300, 490, 120, 10, 'rgba(0,0,0,0.3)', null, 5);
    panel(300, 490, Math.max(4, 120 * frac), 10, frac > 0.4 ? '#6fbf73' : '#d1604f', null, 5);
  }

  const TOOL_POS = {
    scale: [40, 600], stone: [230, 600], acid: [420, 600], loupe: [610, 600], back: [610, 600], bill: [800, 600]
  };

  function drawTools(c) {
    if (!c) return;
    const keys = { scale: '1', stone: '2', acid: '3', loupe: '5', back: '5', bill: '4' };
    const labels = { scale: 'Weigh', stone: 'Touchstone', acid: 'Acid test', loupe: 'Loupe', back: 'Check the back', bill: 'Read bill' };
    const list = ['scale', 'stone', 'acid', g.upgrades.includes('loupe') ? 'loupe' : 'back', 'bill'];
    for (const k of list) {
      const [x, y] = TOOL_POS[k];
      const done = !!c.tests[k];
      const avail = S.canTest(g, k) && g.phase === 'counter';
      const cost = S.testCost(g, k);
      let sub = cost + ' min';
      if (done) sub = 'done';
      if (k === 'bill' && !c.hasBill) sub = 'no bill';
      button('test:' + k, x, y, 180, 50, labels[k], { key: keys[k], sub, disabled: !avail, color: done ? '#6b5a44' : C.woodLight, size: 17 });
    }
    // tool results sit above the buttons in the notebook
  }

  function drawNotebook(c) {
    panel(20, 250, 200, 180, C.paper, '#c9a877', 6);
    ctx.strokeStyle = '#d9b9b9';
    for (let y = 290; y < 425; y += 22) { ctx.beginPath(); ctx.moveTo(30, y); ctx.lineTo(210, y); ctx.stroke(); }
    text('नोंदवही', 120, 276, 18, C.red, 'center', 700, SERIF);
    if (!c) return;
    let y = 306;
    const t = c.tests;
    const line = (s, col) => { text(s, 32, y, 14, col || C.ink, 'left', 600); y += 22; };
    if (t.scale) line('Weight ' + t.scale.reading.toFixed(t.scale.precise ? 2 : 1) + ' g');
    if (t.stone) line(t.stone.plated ? 'Stone: dull, brass' : 'Stone: about ' + t.stone.karat + 'K', t.stone.plated ? C.red : C.ink);
    if (t.acid) line(t.acid.plated ? 'Acid: brass' : 'Acid: ' + t.acid.karat + 'K', t.acid.plated ? C.red : C.ink);
    if (t.back) line(t.back.stones ? 'Back: ' + t.back.stones.toFixed(2) + ' g stones' : 'Back: no stones seen');
    if (t.loupe) {
      const l = t.loupe;
      if (l.stones) line('Loupe: ' + l.stones.toFixed(2) + ' g stones', C.red);
      if (l.filler) line('Loupe: ' + l.filler.toFixed(2) + ' g lac', C.red);
      if (l.core) line('Loupe: brass core inside', C.red);
      if (l.plated) line('Loupe: plating worn off', C.red);
      if (!l.stones && !l.filler && !l.core && !l.plated) line('Loupe: all gold');
    }
    const est = S.estimate(g, c);
    if (est) {
      y = Math.max(y, 372);
      line(est.plated ? 'Gold value: almost nil' : 'Gold value ~' + inr(est.value), C.green);
      if (est.notes.length) line('(' + est.notes[0] + ')', C.inkSoft);
    } else if (!Object.keys(t).length) {
      line('Nothing tested yet.', C.inkSoft);
    }
  }

  function drawDeal(c) {
    if (!c) return;
    const x = 1000, y = 520;
    panel(x, y, 260, 190, 'rgba(251, 244, 228, 0.97)', C.brass, 10);
    text('Your offer', x + 130, y + 26, 16, C.inkSoft, 'center', 600);
    button('offer-',  x + 12, y + 36, 44, 40, '-', { color: C.woodLight, size: 24 });
    panel(x + 62, y + 36, 136, 40, '#fff', '#c9a877', 6);
    text(inr(offer), x + 130, y + 63, 22, C.ink, 'center', 700);
    button('offer+', x + 204, y + 36, 44, 40, '+', { color: C.woodLight, size: 24 });
    text('step ' + inr(offerStep()), x + 130, y + 92, 12, C.inkSoft, 'center', 500);
    const active = g.phase === 'counter';
    button('counter', x + 12, y + 100, 236, 38, 'Offer ' + inr(offer), { key: 'C', disabled: !active, color: C.green, size: 16 });
    button('accept', x + 12, y + 144, 114, 36, 'Pay ask', { key: 'A', disabled: !active, color: C.teal, size: 15 });
    button('refuse', x + 134, y + 144, 114, 36, 'Refuse', { key: 'R', disabled: !active, color: C.red, size: 15 });
  }

  function offerStep() {
    return offer >= 100000 ? 1000 : 500;
  }

  function drawBill(c) {
    const b = c.bill;
    const x = 640, y = 62, w = 290, h = 452;
    ctx.save();
    ctx.shadowColor = C.shadow; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
    panel(x, y, w, h, '#fdf8ea', null, 3);
    ctx.restore();
    text(b.shop, x + w / 2, y + 36, 22, C.red, 'center', 700, SERIF);
    text('सराफ बाजार', x + w / 2, y + 58, 13, C.inkSoft, 'center', 500);
    ctx.strokeStyle = C.red; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 16, y + 68); ctx.lineTo(x + w - 16, y + 68); ctx.stroke();
    text('बिल क्र. ' + dev(b.no), x + 18, y + 90, 14, C.ink, 'left', 600);
    text('जुने बिल', x + w - 18, y + 90, 14, C.inkSoft, 'right', 600);
    const rows = [
      ['वस्तू', S.PIECES[c.piece.kind].mr],
      ['वजन', dev(b.weight.toFixed(2)) + ' ग्रॅम'],
      ['कॅरेट', dev(b.karat)],
      ['सोन्याची किंमत', dev(inr(b.gold))],
      ['घडणावळ (' + dev(b.makingPct) + '%)', dev(inr(b.making))]
    ];
    if (b.wastage) rows.push(['घट (' + dev(b.wastagePct) + '%)', dev(inr(b.wastage))]);
    rows.push(['जीएसटी ३%', dev(inr(b.gst))]);
    let yy = y + 124;
    for (const [k, v] of rows) {
      text(k, x + 18, yy, 16, C.ink, 'left', 500);
      text(v, x + w - 18, yy, 16, C.ink, 'right', 600);
      yy += 30;
    }
    ctx.beginPath(); ctx.moveTo(x + 16, yy - 16); ctx.lineTo(x + w - 16, yy - 16); ctx.stroke();
    text('एकूण', x + 18, yy + 10, 19, C.ink, 'left', 700);
    text(dev(inr(b.total)), x + w - 18, yy + 10, 19, C.ink, 'right', 700);

    const flags = c.tests.bill && c.tests.bill.flags;
    // The apprentice's notes go on a slip clipped under the bill, so long notes never run off the paper.
    if (flags) {
      const lines = flags.length ? flags : ['Nothing odd on this bill.'];
      font(13, 500);
      let count = 0;
      for (const f of lines) {
        let line = '';
        for (const word of f.split(' ')) {
          const t = line ? line + ' ' + word : word;
          if (ctx.measureText(t).width > w - 36 && line) { count++; line = word; } else line = t;
        }
        count++;
      }
      const nx = 940, nw = 300;
      const sy = 232;
      const sh = 30 + count * 17 + 8;
      ctx.save();
      ctx.shadowColor = C.shadow; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      panel(nx, sy, nw, sh, '#eef5ea', '#9fbf9a', 6);
      ctx.restore();
      text('Apprentice:', nx + 14, sy + 22, 14, C.teal, 'left', 700);
      let fy = sy + 42;
      for (const f of lines) fy = wrap(f, nx + 14, fy, nw - 28, 17, 13, C.teal, 'left', 500) + 17;
    }
    button('closebill', x + w - 34, y + 6, 28, 26, 'x', { color: C.red, size: 15 });
  }

  function outcomeText(e) {
    const piece = S.PIECES[e.piece].en;
    if (e.outcome === 'bought') return 'Bought the ' + piece + ' for ' + inr(e.price) + '.';
    if (e.outcome === 'refused') return 'You refused. They take the ' + piece + ' and leave.';
    if (e.outcome === 'walked') return 'They did not like the price and walked out.';
    if (e.outcome === 'impatient') return 'They got tired of waiting and left.';
    return '';
  }

  function drawReaction() {
    const d = g.dayState;
    const e = d.lastEntry;
    panel(300, 250, 420, 170, 'rgba(251, 244, 228, 0.98)', C.brass, 12);
    wrap(outcomeText(e), 510, 292, 380, 24, 19, C.ink, 'center', 700);
    const repTxt = e.rep > 0 ? 'Reputation +' + e.rep : e.rep < 0 ? 'Reputation ' + e.rep : 'Reputation unchanged';
    text(repTxt, 510, 350, 16, e.rep > 0 ? C.green : e.rep < 0 ? C.red : C.inkSoft, 'center', 600);
    text('The true value comes out at closing time.', 510, 376, 13, C.inkSoft, 'center', 500);
    button('next', 410, 386, 200, 30, 'Next customer', { color: C.teal, size: 15 });
  }

  function drawEvening(season) {
    background();
    topBar();
    const d = g.dayState;
    panel(40, 66, 760, 630, 'rgba(251, 244, 228, 0.97)', C.brass, 12);
    text(season ? 'Closing the till, day 7' : 'Evening, day ' + g.day, 70, 106, 28, C.woodDark, 'left', 700);
    const cols = [70, 240, 340, 445, 560, 660];
    const heads = ['Customer', 'Piece', 'Paid', 'Gold value', 'Profit', 'Result'];
    heads.forEach((h, i) => text(h, cols[i], 146, 14, C.inkSoft, 'left', 700));
    let y = 174;
    for (const e of d.ledger) {
      const wrong = S.isWrongCall(e);
      text(e.name, cols[0], y, 15, C.ink, 'left', 600);
      text(S.PIECES[e.piece].en, cols[1], y, 15, C.ink, 'left', 500);
      text(e.outcome === 'bought' ? inr(e.price) : '-', cols[2], y, 15, C.ink, 'left', 500);
      text(inr(e.value), cols[3], y, 15, C.ink, 'left', 500);
      text(e.outcome === 'bought' ? inr(e.profit) : '-', cols[4], y, 15, e.profit < 0 ? C.red : C.green, 'left', 600);
      let res;
      if (e.outcome === 'bought') {
        if (e.trick && e.trick !== 'dupatta') res = (wrong ? 'Fooled, ' : 'Caught, ') + shortTrick(e.trick);
        else res = e.profit < 0 ? 'Paid over value' : 'Bought';
      } else {
        res = (e.outcome === 'refused' ? 'Refused' : e.outcome === 'walked' ? 'Walked' : 'Left waiting');
        if (e.trick && e.trick !== 'dupatta') res += ', ' + shortTrick(e.trick);
      }
      text(res, cols[5], y, 12, wrong ? C.red : C.inkSoft, 'left', 600);
      y += 28;
    }
    if (d.unserved) {
      text(d.unserved + ' customer' + (d.unserved > 1 ? 's' : '') + ' still outside at 6 pm went elsewhere.', 70, y + 6, 14, C.red, 'left', 600);
      y += 26;
    }
    const sum = g.history[g.history.length - 1];
    ctx.strokeStyle = '#c9a877';
    ctx.beginPath(); ctx.moveTo(70, 600); ctx.lineTo(770, 600); ctx.stroke();
    text('Melter paid ' + inr(d.melted || 0) + ' for today\'s gold, after a 2% refining cut.', 70, 628, 15, C.inkSoft, 'left', 500);
    text('Day profit ' + inr(sum ? sum.profit : 0), 70, 660, 20, sum && sum.profit < 0 ? C.red : C.green, 'left', 700);
    text('Cash ' + inr(g.cash), 330, 660, 20, C.ink, 'left', 700);
    text('Reputation ' + Math.round(g.rep), 520, 660, 20, C.ink, 'left', 700);

    // upgrades
    panel(820, 66, 420, 630, 'rgba(251, 244, 228, 0.97)', C.brass, 12);
    if (season) {
      button('season', 880, 600, 300, 56, 'See the season result', { color: C.red });
      text('The wedding season is over.', 1030, 120, 22, C.woodDark, 'center', 700);
      wrap('Seven days at the counter are done. See how the shop came through.', 1030, 160, 340, 24, 16, C.inkSoft, 'center', 500);
      drawUpgradeList(true);
      return;
    }
    text('Spend on one upgrade', 1030, 106, 22, C.woodDark, 'center', 700);
    drawUpgradeList(false);
    const bought = d.boughtUpgrade;
    button('nextday', 880, 620, 300, 52, bought ? 'Next morning' : 'Next morning, no upgrade', { color: C.green, size: 18 });
  }

  function shortTrick(t) {
    return { plated: 'plated brass', making: 'making charges', wastage: 'wastage line', purity: 'bill karat',
      stones: 'stones', lac: 'lac filled', dupatta: 'in a hurry', core: 'brass core' }[t] || t;
  }

  function drawUpgradeList(season) {
    let y = 130;
    for (const u of S.UPGRADES) {
      const owned = g.upgrades.includes(u.id);
      const boughtToday = g.dayState.boughtUpgrade;
      panel(840, y, 380, 112, owned ? '#e3efd9' : '#fffaf0', '#d8c39c', 8);
      text(u.name, 856, y + 28, 18, C.ink, 'left', 700);
      text(inr(u.price), 1204, y + 28, 17, C.red, 'right', 700);
      wrap(u.text, 856, y + 52, 350, 18, 13, C.inkSoft, 'left', 500);
      if (owned) text(boughtToday === u.id ? 'Bought tonight' : 'Owned', 1204, y + 100, 13, C.green, 'right', 700);
      else if (!season) {
        const can = !boughtToday && g.cash >= u.price;
        const n = S.UPGRADES.indexOf(u) + 1;
        button('buy:' + u.id, 1110, y + 78, 94, 28, n + '  Buy', { color: C.teal, size: 14, disabled: !can });
      }
      y += 120;
    }
  }

  function drawSeason() {
    background();
    topBar();
    const r = S.seasonResult(g);
    panel(240, 80, 800, 600, 'rgba(251, 244, 228, 0.98)', C.brass, 14);
    text('हंगाम संपला', 640, 140, 40, C.woodDark, 'center', 800, SERIF);
    text(r.title, 640, 184, 26, C.red, 'center', 700);
    const rows = [
      ['Cash at the end', inr(r.cash)],
      ['Profit over the season', inr(r.profit)],
      ['Reputation', Math.round(r.rep) + ' of 100'],
      ['Pieces bought', String(r.bought)],
      ['Wrong calls', String(r.wrong)],
      ['Bills you misread', String(r.misread)],
      ['Score', inr(r.score)]
    ];
    let y = 240;
    for (const [k, v] of rows) {
      text(k, 360, y, 20, C.inkSoft, 'left', 500);
      text(v, 920, y, 22, C.ink, 'right', 700);
      y += 40;
    }
    // day by day profit bars
    const bx = 360, bw = 560, by = 530;
    const max = Math.max(1000, ...g.history.map(h => Math.abs(h.profit)));
    g.history.forEach((h, i) => {
      const w = bw / 7 - 12;
      const x = bx + i * (bw / 7);
      const hh = Math.abs(h.profit) / max * 50;
      ctx.fillStyle = h.profit >= 0 ? C.green : C.red;
      if (h.profit >= 0) ctx.fillRect(x, by - hh, w, hh);
      else ctx.fillRect(x, by, w, hh);
      text('D' + h.day, x + w / 2, by + 70, 12, C.inkSoft, 'center', 600);
    });
    ctx.strokeStyle = C.inkSoft;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by); ctx.stroke();
    text('Score is profit, plus 400 for each reputation point above 50, minus 800 for each misread bill.', 640, 624, 13, C.inkSoft, 'center', 500);
    button('again', 470, 636, 340, 38, 'Play another season', { color: C.red });
  }

  function drawHelp() {
    ctx.fillStyle = 'rgba(20,10,5,0.6)';
    ctx.fillRect(0, 0, W, H);
    panel(220, 60, 840, 600, C.cream, C.brass, 12);
    text('How to play', 640, 105, 30, C.woodDark, 'center', 700);
    const lines = [
      ['Morning', 'Set your buying margin. It sets where your first offer starts.'],
      ['1  Weigh', 'Puts the piece on the scale. Old scales read within 0.15 g.'],
      ['2  Touchstone', 'Rub the piece on the black stone. Shows the karat within about 1, and shows brass.'],
      ['3  Acid test', 'Slower, but the karat is right within 0.3.'],
      ['5  Back or loupe', 'Turn the piece over to look for stones. A loupe also finds lac and a brass core.'],
      ['4  Read bill', 'The bill from when the piece was bought. Making charges and wastage are not paid back on old gold.'],
      ['C  Offer', 'Offer the amount in the box. Use + and - or the up and down arrow keys to change it.'],
      ['A  Pay ask', 'Pay what the customer asked.'],
      ['R  Refuse', 'Send them away.'],
      ['Evening', 'Old gold goes to the melter overnight at its true gold value, less 2%. Then buy one upgrade.'],
      ['Patience', 'Every test uses up the customer\'s patience. At zero they leave.'],
      ['', 'All rates, prices and percentages are game numbers.']
    ];
    let y = 146;
    for (const [k, v] of lines) {
      text(k, 250, y, 16, C.red, 'left', 700);
      wrap(v, 410, y, 620, 20, 15, C.ink, 'left', 500);
      y += 40;
    }
    button('closehelp', 540, 610, 200, 38, 'Close', { color: C.teal });
  }

  function drawPause() {
    ctx.fillStyle = 'rgba(20,10,5,0.6)';
    ctx.fillRect(0, 0, W, H);
    panel(440, 200, 400, 320, C.cream, C.brass, 12);
    text('Menu', 640, 250, 28, C.woodDark, 'center', 700);
    text('Your season is saved in this browser.', 640, 282, 15, C.inkSoft, 'center', 500);
    button('resume', 500, 310, 280, 48, 'Back to the shop', { color: C.green });
    button('help2', 500, 372, 280, 48, 'How to play', { color: C.teal });
    button('totitle', 500, 434, 280, 48, 'Title screen', { color: C.woodLight });
  }

  // ---------- flow ----------

  function setOfferFromSuggestion() {
    const d = g && g.dayState;
    const c = d && d.current;
    if (!c) return;
    offer = S.suggestedOffer(g, c);
  }

  function newSeason() {
    g = S.newGame();
    g.phase = 'morning';
    screen = 'morning';
    confirmNew = false;
    save();
    Snd.play('bell');
  }

  function continueGame() {
    g = S.load();
    if (!g) { screen = 'title'; return; }
    screen = g.phase === 'reaction' ? 'counter' : g.phase;
    if (g.phase === 'season') screen = 'season';
    setOfferFromSuggestion();
  }

  function onTest(k) {
    if (!S.canTest(g, k)) return;
    const res = S.runTest(g, k);
    Snd.play(k === 'scale' ? 'scale' : k === 'bill' ? 'paper' : k === 'acid' ? 'acid' : k === 'stone' ? 'rub' : 'tick');
    const id = g.dayState.current.id;
    if (fx.piece !== id) { fx.piece = id; fx.scaleAt = fx.stoneAt = fx.acidAt = null; }
    if (k === 'scale') fx.scaleAt = anim.t;
    if (k === 'stone') fx.stoneAt = anim.t;
    if (k === 'acid') fx.acidAt = anim.t;
    if (S.checkPatience(g)) {
      Snd.play('refuse');
      speech = '';
    } else {
      setOfferFromSuggestion();
    }
    save();
  }

  function onDecide(action) {
    if (g.phase !== 'counter') return;
    const res = S.decide(g, action, offer);
    if (!res) return;
    if (res.result === 'nocash') { showToast('Not enough cash in the till for that.', C.red); return; }
    if (res.result === 'countered') {
      speech = res.reply;
      Snd.play('tick');
    } else {
      speech = '';
      Snd.play(res.result === 'bought' ? 'coin' : 'refuse');
      if (res.result === 'bought') coins();
      const c = g.dayState.current;
      c.mood = res.result === 'bought' ? 'happy' : 'sad';
      const e = g.dayState.lastEntry;
      if (res.result === 'bought') cashFloat = { amount: -res.price, at: anim.t };
      // A shake when the call costs reputation: a lowball, a refusal of an honest seller, or a walkout.
      if (e && e.rep < 0) shakeUntil = anim.t + 0.45;
    }
    save();
  }

  function onNext() {
    if (g.phase !== 'reaction') return;
    S.advance(g);
    speech = '';
    if (g.phase === 'counter') {
      anim.customerIn = 0;
      billShown = true;
      setOfferFromSuggestion();
      Snd.play('bell');
    } else {
      screen = g.phase === 'season' ? 'evening-final' : 'evening';
      Snd.play('shutter');
    }
    save();
  }

  function coins() {
    for (let i = 0; i < 14; i++) {
      particles.push({ x: 470 + Math.random() * 40 - 20, y: 470, vx: Math.random() * 120 - 60, vy: -Math.random() * 180 - 60, life: 1 });
    }
  }

  function act(id) {
    Snd.unlock();
    if (id === 'closebill') { billShown = false; return; }
    if (id === 'mute') { Snd.muted = !Snd.muted; return; }
    if (help) { if (id === 'closehelp') help = false; return; }
    if (id === 'help' || id === 'help2') { help = true; Snd.play('click'); return; }
    if (paused) {
      if (id === 'resume') paused = false;
      if (id === 'totitle') { paused = false; screen = 'title'; }
      return;
    }
    if (id === 'pause') { if (screen !== 'title') paused = true; return; }

    if (screen === 'title') {
      if (confirmNew) {
        if (id === 'newyes') newSeason();
        if (id === 'newno') confirmNew = false;
        return;
      }
      if (id === 'new') { if (S.load() && S.load().phase !== 'season') confirmNew = true; else newSeason(); }
      if (id === 'continue') continueGame();
      if (id === 'howto') help = true;
      return;
    }
    if (screen === 'morning') {
      if (id === 'margin-') g.margin = Math.max(2, g.margin - 1);
      if (id === 'margin+') g.margin = Math.min(18, g.margin + 1);
      if (id === 'open') {
        S.startDay(g);
        screen = 'counter';
        anim.customerIn = 0;
        speech = '';
        setOfferFromSuggestion();
        Snd.play('shutter');
      }
      save();
      return;
    }
    if (screen === 'counter') {
      if (id.startsWith('test:')) {
        const k = id.slice(5);
        if (k === 'bill' && g.dayState.current.tests.bill) { billShown = !billShown; return; }
        onTest(k);
        return;
      }
      if (id === 'offer-') offer = Math.max(0, offer - offerStep());
      if (id === 'offer+') offer += offerStep();
      if (id === 'counter') onDecide('offer');
      if (id === 'accept') onDecide('accept');
      if (id === 'refuse') onDecide('refuse');
      if (id === 'next') onNext();
      return;
    }
    if (screen === 'evening') {
      if (id.startsWith('buy:')) {
        if (S.buyUpgrade(g, id.slice(4))) { Snd.play('upgrade'); save(); }
        return;
      }
      if (id === 'nextday') {
        S.endEvening(g);
        screen = 'morning';
        Snd.play('bell');
        save();
      }
      return;
    }
    if (screen === 'evening-final') {
      if (id === 'season') { screen = 'season'; save(); }
      return;
    }
    if (screen === 'season') {
      if (id === 'again') { S.clearSave(); newSeason(); }
    }
  }

  // ---------- input ----------

  function toCanvas(ev) {
    const r = cv.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
  }

  cv.addEventListener('mousemove', ev => { mouse = toCanvas(ev); });
  cv.addEventListener('mouseleave', () => { mouse = { x: -1, y: -1 }; });
  let draggingSlider = false;
  cv.addEventListener('mousedown', ev => {
    const p = toCanvas(ev);
    mouse = p;
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        if (b.id === 'slider') { draggingSlider = true; slideTo(p.x); return; }
        act(b.id);
        return;
      }
    }
  });
  cv.addEventListener('mousemove', ev => { if (draggingSlider) slideTo(toCanvas(ev).x); });
  window.addEventListener('mouseup', () => { draggingSlider = false; });

  function slideTo(x) {
    const sx = 400, sw = 480;
    const f = Math.max(0, Math.min(1, (x - sx) / sw));
    g.margin = Math.round(2 + f * 16);
    save();
  }

  window.addEventListener('keydown', ev => {
    const k = ev.key.toLowerCase();
    if (k === 'h') { help = !help; return; }
    if (k === 'escape') {
      if (help) help = false;
      else if (screen !== 'title') paused = !paused;
      return;
    }
    if (k === 'm') { Snd.muted = !Snd.muted; return; }
    if (help || paused) return;
    if (screen === 'title') {
      if (k === 'enter' || k === ' ') { const s = S.load(); if (s && s.phase !== 'season') act('continue'); else act('new'); }
      return;
    }
    if (screen === 'morning') {
      if (k === 'arrowleft') act('margin-');
      if (k === 'arrowright') act('margin+');
      if (k === 'enter' || k === ' ') act('open');
      return;
    }
    if (screen === 'counter') {
      if (g.phase === 'reaction') {
        if (k === 'enter' || k === ' ' || k === 'n') act('next');
        return;
      }
      const map = { 1: 'scale', 2: 'stone', 3: 'acid', 4: 'bill', 5: g.upgrades.includes('loupe') ? 'loupe' : 'back' };
      if (map[k]) { act('test:' + map[k]); return; }
      if (k === 'arrowup') { offer += offerStep(); return; }
      if (k === 'arrowdown') { offer = Math.max(0, offer - offerStep()); return; }
      if (k === 'c' || k === 'enter') act('counter');
      if (k === 'a') act('accept');
      if (k === 'r') act('refuse');
      return;
    }
    if (screen === 'evening') {
      if (k === 'enter' || k === ' ') act('nextday');
      const n = Number(k);
      if (n >= 1 && n <= S.UPGRADES.length) act('buy:' + S.UPGRADES[n - 1].id);
    }
    if (screen === 'evening-final' && (k === 'enter' || k === ' ')) act('season');
  });

  // ---------- main loop ----------

  function drawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt * 0.9;
      p.vy += 500 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = C.gold;
      ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.brassDark; ctx.lineWidth = 1; ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0);
    lastTs = ts;
    anim.t += dt;
    anim.scaleSwing += dt * 9;
    if (anim.customerIn < 1) anim.customerIn = Math.min(1, anim.customerIn + dt * 2.5);
    buttons = [];

    ctx.save();
    if (anim.t < shakeUntil) {
      const k = (shakeUntil - anim.t) / 0.45;
      ctx.translate(Math.sin(anim.t * 70) * 7 * k, Math.cos(anim.t * 55) * 4 * k);
    }
    if (screen === 'title') drawTitle();
    else if (screen === 'morning') drawMorning();
    else if (screen === 'counter') { drawCounter(); drawParticles(dt); }
    else if (screen === 'evening') drawEvening(false);
    else if (screen === 'evening-final') drawEvening(true);
    else if (screen === 'season') drawSeason();

    if (toast && screen === 'counter' && anim.t < toast.until) {
      panel(440, 60, 400, 40, 'rgba(44, 26, 14, 0.92)', null, 8);
      text(toast.msg, 640, 86, 16, '#fff3cf', 'center', 600);
    }
    if (paused) drawPause();
    if (help) drawHelp();
    ctx.restore();
    requestAnimationFrame(frame);
  }

  function fit() {
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    cv.style.width = Math.floor(W * s) + 'px';
    cv.style.height = Math.floor(H * s) + 'px';
  }
  window.addEventListener('resize', fit);

  // Exposed for scripted playtests.
  window.SarafGame = {
    state: () => g,
    screen: () => screen,
    offer: () => offer,
    buttons: () => buttons.map(b => Object.assign({}, b)),
    act
  };

  Promise.all([
    document.fonts.load('700 32px "Noto Sans Devanagari"'),
    document.fonts.load('700 32px "Noto Serif Devanagari"')
  ]).catch(() => {}).then(() => {
    fit();
    requestAnimationFrame(frame);
  });
})();
