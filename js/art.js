// Drawn art for Saraf Counter: the shop, customers, pieces and tool effects.
// Everything is drawn with canvas paths, so there are no image files to load.
(function (root) {
  'use strict';

  const W = 1280, H = 720;
  const SERIF = '"Noto Serif Devanagari", "Noto Sans Devanagari", serif';

  function hashStr(s) {
    let h = 7;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // ---------- shop ----------

  let shopCache = null;

  function woodGrain(b, x, y, w, h, seed, alpha) {
    const r = mulberry(seed);
    b.save();
    b.beginPath(); b.rect(x, y, w, h); b.clip();
    for (let i = 0; i < w / 6; i++) {
      b.strokeStyle = 'rgba(40, 18, 6,' + (alpha * (0.3 + r() * 0.7)).toFixed(3) + ')';
      b.lineWidth = 0.6 + r() * 1.2;
      const gx = x + r() * w;
      b.beginPath();
      b.moveTo(gx, y);
      b.bezierCurveTo(gx + 6 - r() * 12, y + h * 0.3, gx + 6 - r() * 12, y + h * 0.7, gx + 4 - r() * 8, y + h);
      b.stroke();
    }
    b.restore();
  }

  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawShelfUnit(b, x, y, w, h) {
    // Wooden cabinet with glass doors and lit shelves of necklace stands.
    b.fillStyle = '#4a2a16';
    b.fillRect(x - 6, y - 6, w + 12, h + 6);
    b.fillStyle = '#6a3f22';
    b.fillRect(x, y, w, h);
    woodGrain(b, x, y, w, h, 3, 0.25);
    const rows = 3;
    const rh = h / rows;
    for (let i = 0; i < rows; i++) {
      const sy = y + i * rh;
      const glow = b.createLinearGradient(0, sy, 0, sy + rh);
      glow.addColorStop(0, '#f6dfa8');
      glow.addColorStop(1, '#c99a5a');
      b.fillStyle = glow;
      b.fillRect(x + 6, sy + 5, w - 12, rh - 8);
      // necklace busts
      for (let k = 0; k < 3; k++) {
        const bx = x + 40 + k * ((w - 60) / 2.4);
        const by = sy + rh - 8;
        b.fillStyle = '#7a1f2b';
        b.beginPath();
        b.moveTo(bx - 18, by);
        b.quadraticCurveTo(bx - 16, by - 30, bx, by - 36);
        b.quadraticCurveTo(bx + 16, by - 30, bx + 18, by);
        b.closePath();
        b.fill();
        b.fillStyle = '#f0c64e';
        b.beginPath();
        b.moveTo(bx - 11, by - 30);
        b.quadraticCurveTo(bx, by - 8 - (k % 2) * 6, bx + 11, by - 30);
        b.lineWidth = 3;
        b.strokeStyle = '#e8b93c';
        b.stroke();
        if (k === 1) { b.beginPath(); b.arc(bx, by - 12, 3.5, 0, Math.PI * 2); b.fill(); }
      }
      b.fillStyle = '#3b2110';
      b.fillRect(x + 6, sy + rh - 8, w - 12, 4);
    }
    // glass reflection streaks
    b.fillStyle = 'rgba(255,255,255,0.13)';
    b.beginPath();
    b.moveTo(x + 20, y + h); b.lineTo(x + 70, y); b.lineTo(x + 92, y); b.lineTo(x + 42, y + h);
    b.closePath(); b.fill();
    b.beginPath();
    b.moveTo(x + 52, y + h); b.lineTo(x + 102, y); b.lineTo(x + 110, y); b.lineTo(x + 60, y + h);
    b.closePath(); b.fill();
    // brass handles
    b.fillStyle = '#d4a64a';
    b.fillRect(x + w / 2 - 2, y + 8, 4, h - 16);
  }

  function drawStreetBack(b, x, y, w, h) {
    // The shopfront opening onto the bazar: sky, opposite shops, awnings.
    b.save();
    b.beginPath(); b.rect(x, y, w, h); b.clip();
    const sky = b.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#f7d9a0');
    sky.addColorStop(0.6, '#f2c48a');
    sky.addColorStop(1, '#d9a36a');
    b.fillStyle = sky;
    b.fillRect(x, y, w, h);
    // far buildings
    const cols = ['#c98a62', '#b5764f', '#d39b70', '#a86b4c', '#c2835c'];
    let bx = x - 10;
    let i = 0;
    while (bx < x + w) {
      const bw = 60 + ((i * 37) % 40);
      const bh = 110 + ((i * 53) % 60);
      b.fillStyle = cols[i % cols.length];
      b.fillRect(bx, y + h - 70 - bh, bw, bh + 70);
      b.fillStyle = 'rgba(60, 30, 15, 0.45)';
      for (let wy = y + h - 60 - bh; wy < y + h - 80; wy += 26) {
        for (let wx = bx + 8; wx < bx + bw - 12; wx += 22) b.fillRect(wx, wy, 11, 15);
      }
      // shop sign boards
      b.fillStyle = ['#2d5a4a', '#8a2b24', '#2a4468'][i % 3];
      b.fillRect(bx + 4, y + h - 96, bw - 8, 14);
      bx += bw + 4;
      i++;
    }
    // awnings over the opposite shops
    for (let ax = x; ax < x + w; ax += 70) {
      b.fillStyle = ((ax / 70) | 0) % 2 ? '#d8c39a' : '#b8473a';
      b.beginPath();
      b.moveTo(ax, y + h - 82);
      b.lineTo(ax + 70, y + h - 82);
      b.lineTo(ax + 64, y + h - 66);
      b.lineTo(ax - 6, y + h - 66);
      b.closePath(); b.fill();
    }
    // street floor
    b.fillStyle = '#a8825a';
    b.fillRect(x, y + h - 40, w, 40);
    b.fillStyle = 'rgba(255,255,255,0.08)';
    b.fillRect(x, y + h - 40, w, 3);
    b.restore();

    // wooden frame and brass rail
    b.strokeStyle = '#4a2a16';
    b.lineWidth = 10;
    b.strokeRect(x, y, w, h);
    b.strokeStyle = '#b98a3c';
    b.lineWidth = 2;
    b.strokeRect(x + 6, y + 6, w - 12, h - 12);
  }

  function buildShop() {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const b = cv.getContext('2d');

    // walls with warm plaster and a painted dado
    const wall = b.createLinearGradient(0, 0, 0, 440);
    wall.addColorStop(0, '#f1d6a8');
    wall.addColorStop(1, '#dfb57f');
    b.fillStyle = wall;
    b.fillRect(0, 0, W, H);
    const r = mulberry(11);
    for (let i = 0; i < 1400; i++) {
      b.fillStyle = 'rgba(120, 70, 30,' + (r() * 0.05).toFixed(3) + ')';
      b.fillRect(r() * W, r() * 440, 2 + r() * 3, 2 + r() * 3);
    }
    // ceiling band with brass moulding
    b.fillStyle = '#5a341c';
    b.fillRect(0, 50, W, 14);
    b.fillStyle = '#c9973f';
    b.fillRect(0, 62, W, 3);

    drawShelfUnit(b, 16, 96, 236, 330);
    drawStreetBack(b, 420, 200, 470, 240);

    // framed calendar picture on the right wall
    b.fillStyle = '#4a2a16';
    b.fillRect(1004, 84, 126, 156);
    b.fillStyle = '#c9973f';
    b.fillRect(1008, 88, 118, 148);
    b.fillStyle = '#f8ecd0';
    b.fillRect(1013, 93, 108, 138);
    const halo = b.createRadialGradient(1067, 150, 8, 1067, 150, 46);
    halo.addColorStop(0, '#ffe7a0');
    halo.addColorStop(1, '#e39a3c');
    b.fillStyle = halo;
    b.beginPath(); b.arc(1067, 152, 44, 0, Math.PI * 2); b.fill();
    b.fillStyle = '#8a3b1e';
    b.beginPath(); b.arc(1067, 146, 22, 0, Math.PI * 2); b.fill();
    b.fillStyle = '#f3c869';
    b.beginPath(); b.arc(1067, 140, 13, 0, Math.PI * 2); b.fill();
    b.fillStyle = '#8a3b1e';
    b.fillRect(1040, 172, 54, 30);
    b.fillStyle = '#b5642a';
    b.font = '700 26px ' + SERIF;
    b.textAlign = 'center';
    b.fillText('श्री', 1067, 158);
    // marigold garland over the frame
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const gx = 1000 + t * 134;
      const gy = 82 + Math.sin(t * Math.PI) * 16;
      b.fillStyle = i % 2 ? '#f2a12a' : '#f7c64a';
      b.beginPath(); b.arc(gx, gy, 6, 0, Math.PI * 2); b.fill();
    }

    // wainscot panelling behind the counter
    b.fillStyle = '#7b4a28';
    b.fillRect(0, 392, W, 48);
    woodGrain(b, 0, 392, W, 48, 5, 0.3);
    b.fillStyle = '#c9973f';
    b.fillRect(0, 390, W, 3);

    // counter top: polished wood with a brass edge
    const top = b.createLinearGradient(0, 440, 0, 520);
    top.addColorStop(0, '#a56a3a');
    top.addColorStop(1, '#7a4a28');
    b.fillStyle = top;
    b.fillRect(0, 440, W, 80);
    woodGrain(b, 0, 440, W, 80, 9, 0.22);
    const edge = b.createLinearGradient(0, 438, 0, 447);
    edge.addColorStop(0, '#f0cd7a');
    edge.addColorStop(1, '#9a6f24');
    b.fillStyle = edge;
    b.fillRect(0, 438, W, 8);

    // counter front with carved panels and brass studs
    const front = b.createLinearGradient(0, 520, 0, H);
    front.addColorStop(0, '#5e361c');
    front.addColorStop(1, '#3a2010');
    b.fillStyle = front;
    b.fillRect(0, 520, W, 200);
    woodGrain(b, 0, 520, W, 200, 13, 0.25);
    for (let x = 0; x < W; x += 160) {
      b.strokeStyle = 'rgba(0,0,0,0.28)';
      b.lineWidth = 3;
      rr(b, x + 12, 538, 136, 164, 8); b.stroke();
      b.strokeStyle = 'rgba(240, 205, 122, 0.25)';
      b.lineWidth = 1.5;
      rr(b, x + 18, 544, 124, 152, 6); b.stroke();
      b.fillStyle = '#c9973f';
      for (const [sx, sy] of [[x + 20, 546], [x + 140, 546], [x + 20, 694], [x + 140, 694]]) {
        b.beginPath(); b.arc(sx, sy, 2.5, 0, Math.PI * 2); b.fill();
      }
    }

    // glass display case set into the counter on the right, in front of the deal panel area is avoided
    // velvet pad where pieces are laid
    const pad = b.createRadialGradient(470, 480, 10, 470, 486, 130);
    pad.addColorStop(0, '#3a7563');
    pad.addColorStop(1, '#1f4a3d');
    b.fillStyle = pad;
    b.beginPath(); b.ellipse(470, 486, 130, 30, 0, 0, Math.PI * 2); b.fill();
    b.strokeStyle = '#d4aa55';
    b.lineWidth = 3;
    b.stroke();
    b.strokeStyle = 'rgba(255, 230, 160, 0.35)';
    b.lineWidth = 1;
    b.beginPath(); b.ellipse(470, 486, 122, 25, 0, 0, Math.PI * 2); b.stroke();
    return cv;
  }

  function drawStreetLife(ctx, t) {
    // People walking past the shopfront, clipped to the opening.
    ctx.save();
    ctx.beginPath(); ctx.rect(426, 206, 458, 228); ctx.clip();
    const passers = [
      { speed: 26, offset: 0, dir: 1, cloth: '#b8323a', skin: '#a3653d', kind: 'saree' },
      { speed: 34, offset: 260, dir: -1, cloth: '#efe6d2', skin: '#8d5634', kind: 'kurta' },
      { speed: 20, offset: 520, dir: 1, cloth: '#2f6f8f', skin: '#c98b5c', kind: 'shirt' },
      { speed: 30, offset: 760, dir: -1, cloth: '#d8a12e', skin: '#b97a4e', kind: 'saree' }
    ];
    const span = 560;
    for (const p of passers) {
      const d = (t * p.speed + p.offset) % span;
      const x = p.dir > 0 ? 380 + d : 940 - d;
      const base = 420;
      const bob = Math.abs(Math.sin(t * 6 + p.offset)) * 2;
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = p.cloth;
      ctx.beginPath();
      ctx.moveTo(x - 16, base);
      ctx.lineTo(x - 13, base - 52 - bob);
      ctx.lineTo(x + 13, base - 52 - bob);
      ctx.lineTo(x + 16, base);
      ctx.closePath(); ctx.fill();
      if (p.kind === 'saree') {
        ctx.fillStyle = 'rgba(255, 225, 140, 0.6)';
        ctx.fillRect(x + 2, base - 50 - bob, 6, 50);
      }
      ctx.fillStyle = p.skin;
      ctx.beginPath(); ctx.arc(x, base - 62 - bob, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#221812';
      ctx.beginPath(); ctx.arc(x, base - 65 - bob, 10, Math.PI, Math.PI * 2); ctx.fill();
      if (p.kind === 'kurta') {
        ctx.fillStyle = '#f4efe2';
        ctx.beginPath(); ctx.ellipse(x, base - 72 - bob, 11, 4, 0, Math.PI, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    // glass tint over the opening
    ctx.fillStyle = 'rgba(255, 240, 210, 0.08)';
    ctx.fillRect(420, 200, 470, 240);
    ctx.restore();
  }

  function drawFan(ctx, t, cx, cy) {
    // Ceiling fan seen from below, spinning slowly.
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#3a2414';
    ctx.fillRect(-3, -22, 6, 22);
    const a = t * 2.2;
    ctx.rotate(a);
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      const blade = ctx.createLinearGradient(0, 0, 70, 0);
      blade.addColorStop(0, '#8a5a30');
      blade.addColorStop(1, '#5a341c');
      ctx.fillStyle = blade;
      ctx.beginPath();
      ctx.moveTo(8, -5);
      ctx.lineTo(72, -11);
      ctx.quadraticCurveTo(80, 0, 72, 11);
      ctx.lineTo(8, 5);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(240, 205, 122, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.rotate(-a);
    const hub = ctx.createRadialGradient(-3, -3, 2, 0, 0, 12);
    hub.addColorStop(0, '#f0cd7a');
    hub.addColorStop(1, '#8a6420');
    ctx.fillStyle = hub;
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawTubeLight(ctx, t, x, y, w) {
    const flick = 0.92 + 0.08 * Math.sin(t * 17) * Math.sin(t * 5.3);
    ctx.save();
    ctx.fillStyle = '#6b6b6b';
    ctx.fillRect(x - 8, y - 4, 8, 12);
    ctx.fillRect(x + w, y - 4, 8, 12);
    const glow = ctx.createRadialGradient(x + w / 2, y + 3, 4, x + w / 2, y + 3, w * 0.7);
    glow.addColorStop(0, 'rgba(255, 252, 230,' + (0.35 * flick).toFixed(3) + ')');
    glow.addColorStop(1, 'rgba(255, 252, 230, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - w * 0.3, y - 60, w * 1.6, 150);
    ctx.fillStyle = 'rgba(255, 255, 245,' + flick.toFixed(3) + ')';
    rr(ctx, x, y, w, 7, 3); ctx.fill();
    ctx.strokeStyle = '#c9c2b0';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawShop(ctx, t) {
    if (!shopCache) shopCache = buildShop();
    ctx.drawImage(shopCache, 0, 0);
    drawStreetLife(ctx, t);
    drawTubeLight(ctx, t, 560, 70, 170);
    drawFan(ctx, t, 330, 78);
  }

  // ---------- customers ----------

  const SKINS = ['#b97a4e', '#a3653d', '#c98b5c', '#8d5634', '#d29a6a', '#9c6440'];
  const SAREES = [
    ['#a4232f', '#f0c14b'], ['#1f5f8b', '#e8e0c8'], ['#6d2f7a', '#f2b84b'], ['#c4621f', '#7a1f2b'],
    ['#1f6b4f', '#f0c14b'], ['#b83a6b', '#f7e3a0'], ['#2b3f7a', '#d65a3a']
  ];
  const KURTAS = ['#f1ead8', '#e6dcc0', '#d9e3ea', '#f3e2c2', '#e3ead9'];
  const SHIRTS = ['#c9d8e8', '#f2efe6', '#d8e6d0', '#ecd9d2', '#e8e1b8', '#bfc9d6'];

  function look(c) {
    const h = hashStr(c.name);
    const female = c.gender === 'f';
    const elder = c.name.includes('आजी') || (!female && h % 6 === 0);
    let outfit;
    if (female) outfit = h % 4 === 3 ? 'kurta' : 'saree';
    else outfit = h % 2 ? 'kurta' : 'shirt';
    const hairStyles = female
      ? (elder ? ['bun', 'bun'] : ['braid', 'bun', 'loose', 'braid'])
      : (elder ? ['bald', 'short'] : ['short', 'side', 'short', 'cap']);
    return {
      h, female, elder, outfit,
      skin: SKINS[h % SKINS.length],
      hair: hairStyles[(h >>> 3) % hairStyles.length],
      saree: SAREES[(h >>> 2) % SAREES.length],
      kurta: KURTAS[(h >>> 4) % KURTAS.length],
      shirt: SHIRTS[(h >>> 5) % SHIRTS.length],
      glasses: elder || h % 5 === 1,
      moustache: !female && (elder || h % 3 === 0),
      bindi: female && h % 3 !== 2,
      tikka: !female && h % 7 === 2
    };
  }

  function drawCustomer(ctx, c, cx, baseY, slide, t, leaving) {
    const L = look(c);
    const mood = c.mood || 'waiting';
    const dir = leaving ? 1 : -1;
    const walk = leaving ? 0 : 1 - slide;
    ctx.save();
    ctx.translate(walk * dir * -280, 0);
    if (leaving) ctx.translate(-(1 - slide) * 300, 0);
    ctx.globalAlpha = Math.min(1, slide * 1.6);
    const breathe = Math.sin(t * 1.8 + L.h) * 1.2;
    const sway = leaving ? Math.sin(t * 10) * 3 : 0;
    ctx.translate(sway, breathe);

    const shoulderY = baseY - 128;
    const headY = baseY - 178;

    // back hair for women
    if (L.female && L.hair === 'braid') {
      ctx.fillStyle = L.elder ? '#cfcac2' : '#1e1510';
      ctx.beginPath();
      ctx.moveTo(cx + 26, headY - 10);
      ctx.quadraticCurveTo(cx + 58, headY + 40, cx + 44, shoulderY + 70);
      ctx.quadraticCurveTo(cx + 36, shoulderY + 80, cx + 30, shoulderY + 70);
      ctx.quadraticCurveTo(cx + 40, headY + 40, cx + 14, headY);
      ctx.fill();
    }
    if (L.female && L.hair === 'loose') {
      ctx.fillStyle = '#1e1510';
      ctx.beginPath();
      ctx.ellipse(cx, headY + 16, 46, 56, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // torso and clothing
    const bodyPath = () => {
      ctx.beginPath();
      ctx.moveTo(cx - 84, baseY);
      ctx.quadraticCurveTo(cx - 78, shoulderY + 18, cx - 36, shoulderY);
      ctx.lineTo(cx + 36, shoulderY);
      ctx.quadraticCurveTo(cx + 78, shoulderY + 18, cx + 84, baseY);
      ctx.closePath();
    };
    if (L.outfit === 'saree') {
      const [main, border] = L.saree;
      const grad = ctx.createLinearGradient(cx - 80, 0, cx + 80, 0);
      grad.addColorStop(0, shade(main, -0.25));
      grad.addColorStop(0.5, main);
      grad.addColorStop(1, shade(main, -0.15));
      ctx.fillStyle = grad;
      bodyPath(); ctx.fill();
      // blouse at the shoulders and neckline
      ctx.fillStyle = shade(main, -0.35);
      ctx.beginPath();
      ctx.moveTo(cx - 36, shoulderY);
      ctx.quadraticCurveTo(cx, shoulderY + 26, cx + 36, shoulderY);
      ctx.lineTo(cx + 30, shoulderY - 4);
      ctx.lineTo(cx - 30, shoulderY - 4);
      ctx.fill();
      // pallu over the left shoulder with a gold border
      ctx.fillStyle = shade(main, 0.18);
      ctx.beginPath();
      ctx.moveTo(cx - 40, shoulderY - 2);
      ctx.lineTo(cx - 8, shoulderY + 2);
      ctx.quadraticCurveTo(cx + 30, shoulderY + 60, cx + 62, baseY);
      ctx.lineTo(cx + 22, baseY);
      ctx.quadraticCurveTo(cx - 2, shoulderY + 70, cx - 40, shoulderY + 30);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 8, shoulderY + 2);
      ctx.quadraticCurveTo(cx + 30, shoulderY + 60, cx + 62, baseY);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 16, shoulderY + 8);
      ctx.quadraticCurveTo(cx + 20, shoulderY + 66, cx + 50, baseY);
      ctx.stroke();
      // small motifs on the pallu
      ctx.fillStyle = border;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.arc(cx + 4 + i * 11, shoulderY + 40 + i * 20, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (L.outfit === 'kurta') {
      const main = L.kurta;
      ctx.fillStyle = main;
      bodyPath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.beginPath();
      ctx.moveTo(cx - 84, baseY); ctx.lineTo(cx - 70, baseY); ctx.lineTo(cx - 56, shoulderY + 20); ctx.lineTo(cx - 60, shoulderY + 12);
      ctx.fill();
      // mandarin collar and placket
      ctx.fillStyle = shade(main, -0.12);
      ctx.beginPath();
      ctx.moveTo(cx - 16, shoulderY - 4); ctx.lineTo(cx - 12, shoulderY + 12); ctx.lineTo(cx + 12, shoulderY + 12); ctx.lineTo(cx + 16, shoulderY - 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(90, 60, 30, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, shoulderY + 12); ctx.lineTo(cx, shoulderY + 70); ctx.stroke();
      ctx.fillStyle = '#8a6420';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx, shoulderY + 24 + i * 15, 2, 0, Math.PI * 2); ctx.fill(); }
      if (!L.female && L.h % 3 === 1) {
        // Nehru jacket over the kurta
        ctx.fillStyle = L.h % 2 ? '#3b3a44' : '#5a3a2a';
        ctx.beginPath();
        ctx.moveTo(cx - 84, baseY); ctx.quadraticCurveTo(cx - 78, shoulderY + 18, cx - 36, shoulderY);
        ctx.lineTo(cx - 14, shoulderY + 4); ctx.lineTo(cx - 22, baseY); ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx + 84, baseY); ctx.quadraticCurveTo(cx + 78, shoulderY + 18, cx + 36, shoulderY);
        ctx.lineTo(cx + 14, shoulderY + 4); ctx.lineTo(cx + 22, baseY); ctx.closePath(); ctx.fill();
      }
    } else {
      const main = L.shirt;
      ctx.fillStyle = main;
      bodyPath(); ctx.fill();
      // collar
      ctx.fillStyle = shade(main, -0.08);
      ctx.beginPath(); ctx.moveTo(cx - 20, shoulderY - 2); ctx.lineTo(cx - 4, shoulderY + 20); ctx.lineTo(cx, shoulderY + 6); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 20, shoulderY - 2); ctx.lineTo(cx + 4, shoulderY + 20); ctx.lineTo(cx, shoulderY + 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx, shoulderY + 20); ctx.lineTo(cx, baseY); ctx.stroke();
      ctx.fillStyle = '#6b5a44';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(cx, shoulderY + 32 + i * 20, 1.8, 0, Math.PI * 2); ctx.fill(); }
      if (L.h % 4 === 0) {
        ctx.fillStyle = 'rgba(120, 80, 40, 0.25)';
        for (let yy = shoulderY + 30; yy < baseY; yy += 14) ctx.fillRect(cx - 80, yy, 160, 2);
      }
    }

    // neck and head
    ctx.fillStyle = shade(L.skin, -0.08);
    ctx.fillRect(cx - 13, headY + 26, 26, 26);
    const face = ctx.createRadialGradient(cx - 10, headY - 12, 6, cx, headY, 48);
    face.addColorStop(0, shade(L.skin, 0.14));
    face.addColorStop(1, shade(L.skin, -0.12));
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.moveTo(cx - 35, headY - 8);
    ctx.bezierCurveTo(cx - 36, headY + 30, cx - 20, headY + 44, cx, headY + 45);
    ctx.bezierCurveTo(cx + 20, headY + 44, cx + 36, headY + 30, cx + 35, headY - 8);
    ctx.bezierCurveTo(cx + 34, headY - 40, cx - 34, headY - 40, cx - 35, headY - 8);
    ctx.fill();
    // ears
    ctx.fillStyle = shade(L.skin, -0.05);
    ctx.beginPath(); ctx.ellipse(cx - 36, headY + 4, 6, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 36, headY + 4, 6, 10, 0, 0, Math.PI * 2); ctx.fill();

    drawHair(ctx, L, cx, headY);
    drawFace(ctx, L, c, cx, headY, mood, t, leaving);

    // jewellery
    if (L.female) {
      ctx.fillStyle = '#f0c64e';
      if (L.outfit === 'saree') {
        ctx.strokeStyle = '#e8b93c'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, shoulderY + 8, 18, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.arc(cx + s * 36, headY + 14, 3.5, 0, Math.PI * 2); ctx.fill();
        if (L.h % 2) { ctx.beginPath(); ctx.moveTo(cx + s * 39, headY + 17); ctx.lineTo(cx + s * 36, headY + 26); ctx.lineTo(cx + s * 33, headY + 17); ctx.fill(); }
      }
      if (L.h % 3 === 0) {
        ctx.strokeStyle = '#e8b93c'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx - 6, headY + 12, 3, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawHair(ctx, L, cx, headY) {
    const col = L.elder ? '#d4cfc7' : '#1e1510';
    ctx.fillStyle = col;
    if (L.hair === 'cap') {
      // Gandhi topi
      ctx.fillStyle = '#f4efe2';
      ctx.beginPath();
      ctx.moveTo(cx - 36, headY - 18);
      ctx.lineTo(cx - 30, headY - 40);
      ctx.lineTo(cx + 30, headY - 40);
      ctx.lineTo(cx + 36, headY - 18);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e2dccb';
      ctx.fillRect(cx - 37, headY - 22, 74, 6);
      return;
    }
    if (L.hair === 'bald') {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(cx, headY - 6, 37, 30, 0, Math.PI * 0.95, Math.PI * 1.25);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, headY - 6, 37, 30, 0, Math.PI * 1.75, Math.PI * 2.05);
      ctx.fill();
      return;
    }
    ctx.beginPath();
    if (L.female) {
      ctx.moveTo(cx - 37, headY + 2);
      ctx.bezierCurveTo(cx - 40, headY - 44, cx + 40, headY - 44, cx + 37, headY + 2);
      ctx.quadraticCurveTo(cx + 20, headY - 22, cx, headY - 24);
      ctx.quadraticCurveTo(cx - 20, headY - 22, cx - 37, headY + 2);
    } else if (L.hair === 'side') {
      ctx.moveTo(cx - 37, headY - 2);
      ctx.bezierCurveTo(cx - 42, headY - 46, cx + 42, headY - 46, cx + 37, headY - 4);
      ctx.quadraticCurveTo(cx + 10, headY - 30, cx - 24, headY - 14);
      ctx.quadraticCurveTo(cx - 34, headY - 10, cx - 37, headY - 2);
    } else {
      ctx.moveTo(cx - 37, headY - 2);
      ctx.bezierCurveTo(cx - 40, headY - 44, cx + 40, headY - 44, cx + 37, headY - 2);
      ctx.quadraticCurveTo(cx + 18, headY - 24, cx, headY - 22);
      ctx.quadraticCurveTo(cx - 18, headY - 24, cx - 37, headY - 2);
    }
    ctx.fill();
    if (!L.elder) {
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx - 6, headY - 26, 16, Math.PI * 1.1, Math.PI * 1.5); ctx.stroke();
    }
    if (L.female && L.hair === 'bun') {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(cx + 30, headY - 22, 14, 0, Math.PI * 2); ctx.fill();
      // gajra of flowers
      ctx.fillStyle = '#f7f1e0';
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        ctx.beginPath(); ctx.arc(cx + 30 + Math.cos(a) * 14, headY - 22 + Math.sin(a) * 14, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (L.female && L.hair === 'braid') {
      ctx.fillStyle = '#f0c64e';
      ctx.beginPath(); ctx.arc(cx + 42, shoulderOf(headY), 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  function shoulderOf(headY) { return headY + 118; }

  function drawFace(ctx, L, c, cx, headY, mood, t, leaving) {
    const annoyed = mood === 'annoyed';
    const pleased = mood === 'happy';
    const sad = mood === 'sad' || leaving;
    const eyeY = headY + 2;
    const blink = (t * 0.7 + (L.h % 10) / 10) % 4 < 0.08;

    // brows
    ctx.strokeStyle = L.elder ? '#8a847c' : '#1e1510';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      if (annoyed) { ctx.moveTo(cx + s * 22, eyeY - 13); ctx.lineTo(cx + s * 8, eyeY - 8); }
      else if (pleased) { ctx.moveTo(cx + s * 22, eyeY - 12); ctx.quadraticCurveTo(cx + s * 15, eyeY - 17, cx + s * 8, eyeY - 12); }
      else if (sad) { ctx.moveTo(cx + s * 22, eyeY - 9); ctx.lineTo(cx + s * 8, eyeY - 13); }
      else { ctx.moveTo(cx + s * 22, eyeY - 11); ctx.quadraticCurveTo(cx + s * 15, eyeY - 14, cx + s * 8, eyeY - 11); }
      ctx.stroke();
    }

    // eyes
    const glance = leaving ? 5 : 0;
    for (const s of [-1, 1]) {
      const ex = cx + s * 14;
      if (blink) {
        ctx.strokeStyle = '#1b120c'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ex - 6, eyeY); ctx.lineTo(ex + 6, eyeY); ctx.stroke();
        continue;
      }
      ctx.fillStyle = '#fbf7ee';
      ctx.beginPath(); ctx.ellipse(ex, eyeY, 7, pleased ? 3.6 : 4.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a2416';
      ctx.beginPath(); ctx.arc(ex + glance, eyeY + 0.5, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0d0806';
      ctx.beginPath(); ctx.arc(ex + glance, eyeY + 0.5, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex + glance + 1, eyeY - 0.8, 0.9, 0, Math.PI * 2); ctx.fill();
      if (annoyed) {
        ctx.fillStyle = L.skin;
        ctx.fillRect(ex - 8, eyeY - 6, 16, 3.5);
      }
    }

    if (L.glasses) {
      ctx.strokeStyle = '#3a2a1c';
      ctx.lineWidth = 1.8;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(cx + s * 14, eyeY, 11, 8, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(cx - 3, eyeY - 1); ctx.lineTo(cx + 3, eyeY - 1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 25, eyeY - 2); ctx.lineTo(cx - 36, eyeY - 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 25, eyeY - 2); ctx.lineTo(cx + 36, eyeY - 4); ctx.stroke();
    }

    // nose
    ctx.strokeStyle = shade(L.skin, -0.3);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 1, eyeY + 4);
    ctx.quadraticCurveTo(cx - 4, eyeY + 14, cx + 1, eyeY + 16);
    ctx.quadraticCurveTo(cx + 5, eyeY + 16, cx + 5, eyeY + 13);
    ctx.stroke();

    // cheeks when pleased
    if (pleased) {
      ctx.fillStyle = 'rgba(210, 80, 60, 0.22)';
      ctx.beginPath(); ctx.ellipse(cx - 22, eyeY + 14, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 22, eyeY + 14, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
    }

    // moustache
    const mouthY = eyeY + 26;
    if (L.moustache) {
      ctx.fillStyle = L.elder ? '#cfcac2' : '#241812';
      ctx.beginPath();
      ctx.moveTo(cx - 18, mouthY - 5);
      ctx.quadraticCurveTo(cx - 8, mouthY - 10, cx, mouthY - 6);
      ctx.quadraticCurveTo(cx + 8, mouthY - 10, cx + 18, mouthY - 5);
      ctx.quadraticCurveTo(cx + 8, mouthY - 2, cx, mouthY - 3);
      ctx.quadraticCurveTo(cx - 8, mouthY - 2, cx - 18, mouthY - 5);
      ctx.fill();
    }

    // mouth
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#7a3322';
    ctx.beginPath();
    if (pleased) {
      ctx.fillStyle = '#8e3a2a';
      ctx.moveTo(cx - 11, mouthY - 1);
      ctx.quadraticCurveTo(cx, mouthY + 12, cx + 11, mouthY - 1);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff8ee';
      ctx.fillRect(cx - 7, mouthY, 14, 2.5);
    } else if (annoyed) {
      ctx.moveTo(cx - 10, mouthY + 3);
      ctx.lineTo(cx + 10, mouthY + 1);
      ctx.stroke();
    } else if (sad) {
      ctx.moveTo(cx - 9, mouthY + 4);
      ctx.quadraticCurveTo(cx, mouthY - 3, cx + 9, mouthY + 4);
      ctx.stroke();
    } else {
      ctx.moveTo(cx - 8, mouthY);
      ctx.quadraticCurveTo(cx, mouthY + 3, cx + 8, mouthY);
      ctx.stroke();
    }

    // wrinkles for elders
    if (L.elder) {
      ctx.strokeStyle = 'rgba(70, 40, 20, 0.25)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath(); ctx.moveTo(cx - 16, headY - 20 + i * 5); ctx.quadraticCurveTo(cx, headY - 23 + i * 5, cx + 16, headY - 20 + i * 5); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(cx - 16, mouthY - 4); ctx.quadraticCurveTo(cx - 20, mouthY + 4, cx - 14, mouthY + 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 16, mouthY - 4); ctx.quadraticCurveTo(cx + 20, mouthY + 4, cx + 14, mouthY + 10); ctx.stroke();
    }

    if (L.bindi) {
      ctx.fillStyle = '#a01828';
      ctx.beginPath(); ctx.arc(cx, headY - 14, 3, 0, Math.PI * 2); ctx.fill();
    }
    if (L.tikka) {
      ctx.fillStyle = '#c8281e';
      ctx.fillRect(cx - 2, headY - 20, 4, 9);
    }
  }

  // ---------- pieces ----------

  function goldFill(ctx, x0, y0, x1, y1) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#fff1b0');
    g.addColorStop(0.3, '#f0c552');
    g.addColorStop(0.6, '#d39a2a');
    g.addColorStop(1, '#8e6014');
    return g;
  }

  function gem(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f6dc7a'; ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.moveTo(x - r * 0.3, y - r * 0.4); ctx.lineTo(x + r * 0.1, y - r * 0.5); ctx.lineTo(x - r * 0.2, y); ctx.fill();
    ctx.restore();
  }

  function chainLinks(ctx, pts, size, color) {
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      ctx.strokeStyle = i % 2 ? '#8e6014' : color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (i % 2) ctx.ellipse(x, y, size * 0.55, size, 0, 0, Math.PI * 2);
      else ctx.ellipse(x, y, size, size * 0.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 245, 200, 0.6)';
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(x - size * 0.3, y - size * 0.2, size * 0.3, Math.PI, Math.PI * 1.6); ctx.stroke();
    }
  }

  function curvePoints(n, fn) {
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(fn(i / n));
    return pts;
  }

  function drawPiece(ctx, p, x, y, scale, reveal) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale || 1, scale || 1);
    // contact shadow on the velvet
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath(); ctx.ellipse(2, 20, 50, 9, 0, 0, Math.PI * 2); ctx.fill();
    const gold = goldFill(ctx, -40, -24, 40, 24);
    const stones = reveal && reveal.stones;
    const plated = p.karat === 0;

    switch (p.kind) {
      case 'bangle': {
        ctx.lineWidth = 11;
        ctx.strokeStyle = gold;
        ctx.beginPath(); ctx.ellipse(0, 0, 36, 25, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#7a5210';
        ctx.beginPath(); ctx.ellipse(0, 0, 41.5, 30.5, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#a8741a';
        ctx.beginPath(); ctx.ellipse(0, 0, 30.5, 19.5, 0, 0, Math.PI * 2); ctx.stroke();
        // engraved dots around the band
        ctx.fillStyle = 'rgba(120, 76, 10, 0.7)';
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(Math.cos(a) * 36, Math.sin(a) * 25, 1.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(255, 248, 210, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(-1, -2, 35, 24, 0, Math.PI * 1.08, Math.PI * 1.55); ctx.stroke();
        if (stones) {
          for (let i = 0; i < 7; i++) {
            const a = Math.PI * 0.15 + (i / 6) * Math.PI * 0.7;
            gem(ctx, Math.cos(a) * 36, Math.sin(a) * 25, 3.6, i % 2 ? '#c8243c' : '#f4f0e0');
          }
        }
        if (reveal && reveal.filler) {
          ctx.fillStyle = '#5a2614';
          ctx.beginPath(); ctx.ellipse(30, 14, 6, 4, 0.6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#8a3e22';
          ctx.beginPath(); ctx.ellipse(29, 13, 3, 2, 0.6, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'ring': {
        ctx.lineWidth = 7;
        ctx.strokeStyle = gold;
        ctx.beginPath(); ctx.ellipse(0, 6, 16, 15, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 248, 210, 0.8)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(0, 6, 18, 17, 0, Math.PI * 0.9, Math.PI * 1.3); ctx.stroke();
        // setting
        ctx.fillStyle = goldFill(ctx, -10, -20, 10, -8);
        ctx.beginPath(); ctx.moveTo(-9, -8); ctx.lineTo(9, -8); ctx.lineTo(6, -16); ctx.lineTo(-6, -16); ctx.closePath(); ctx.fill();
        if (stones) gem(ctx, 0, -16, 7, '#e9f3ff');
        else {
          ctx.fillStyle = goldFill(ctx, -7, -23, 7, -9);
          ctx.beginPath(); ctx.ellipse(0, -16, 6, 6.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#8e6014'; ctx.lineWidth = 1; ctx.stroke();
        }
        if (stones) {
          gem(ctx, -9, -10, 3, '#e9f3ff');
          gem(ctx, 9, -10, 3, '#e9f3ff');
        }
        break;
      }
      case 'coin': {
        ctx.fillStyle = gold;
        ctx.beginPath(); ctx.arc(0, 0, 23, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#7a5210'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#8a5c12';
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(Math.cos(a) * 21, Math.sin(a) * 21, 0.9, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#8a5c12';
        ctx.font = '700 17px ' + SERIF;
        ctx.textAlign = 'center';
        ctx.fillText('श्री', 0.8, 6.8);
        ctx.fillStyle = '#fff3c0';
        ctx.fillText('श्री', 0, 6);
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 21, Math.PI * 1.05, Math.PI * 1.4); ctx.stroke();
        break;
      }
      case 'earrings': {
        for (const dx of [-20, 20]) {
          ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(dx, -18, 5, Math.PI * 0.9, Math.PI * 2.4); ctx.stroke();
          ctx.fillStyle = gold;
          ctx.beginPath(); ctx.arc(dx, -8, 5, 0, Math.PI * 2); ctx.fill();
          // jhumka dome
          ctx.beginPath();
          ctx.moveTo(dx - 12, 10);
          ctx.quadraticCurveTo(dx - 10, -6, dx, -6);
          ctx.quadraticCurveTo(dx + 10, -6, dx + 12, 10);
          ctx.closePath();
          ctx.fillStyle = gold;
          ctx.fill();
          ctx.strokeStyle = '#8e6014'; ctx.lineWidth = 1; ctx.stroke();
          ctx.strokeStyle = 'rgba(120, 76, 10, 0.6)';
          for (let k = -2; k <= 2; k++) {
            ctx.beginPath(); ctx.moveTo(dx + k * 4, -3); ctx.lineTo(dx + k * 5, 9); ctx.stroke();
          }
          // pearl drops
          ctx.fillStyle = '#fbf6ea';
          for (let k = -2; k <= 2; k++) {
            ctx.beginPath(); ctx.arc(dx + k * 5, 14 + (2 - Math.abs(k)), 2.2, 0, Math.PI * 2); ctx.fill();
          }
          if (stones) gem(ctx, dx, 0, 3.2, '#1f7a4a');
        }
        break;
      }
      case 'mangalsutra': {
        const pts = curvePoints(26, t => {
          const px = -56 + 112 * t;
          return [px, -16 + 2 * (1 - t) * t * 60];
        });
        chainLinks(ctx, pts, 3, '#f0c552');
        ctx.fillStyle = '#141414';
        for (let i = 6; i <= 20; i += 2) {
          const [px, py] = pts[i];
          ctx.beginPath(); ctx.arc(px, py + 1, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath(); ctx.arc(px - 1, py, 0.9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#141414';
        }
        // vati pendant
        ctx.fillStyle = gold;
        ctx.beginPath(); ctx.ellipse(0, 24, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#8e6014'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#141414';
        ctx.beginPath(); ctx.arc(-4, 24, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(4, 24, 2, 0, Math.PI * 2); ctx.fill();
        if (stones) for (let i = 0; i < 3; i++) gem(ctx, -8 + i * 8, 30, 2.6, '#c8243c');
        break;
      }
      default: {
        // chain or haar
        const heavy = p.kind === 'haar';
        const pts = curvePoints(heavy ? 22 : 28, t => [-56 + 112 * t, -16 + 2 * (1 - t) * t * 60]);
        if (heavy) {
          for (const [px, py] of pts) {
            ctx.fillStyle = gold;
            ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#8e6014'; ctx.lineWidth = 0.8; ctx.stroke();
            ctx.fillStyle = 'rgba(255, 248, 210, 0.7)';
            ctx.beginPath(); ctx.arc(px - 1.5, py - 1.5, 1.4, 0, Math.PI * 2); ctx.fill();
          }
          // pendant
          ctx.fillStyle = gold;
          ctx.beginPath();
          ctx.moveTo(-10, 18); ctx.lineTo(10, 18); ctx.lineTo(0, 36); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#8e6014'; ctx.stroke();
          if (stones) gem(ctx, 0, 24, 4.5, '#c8243c');
          else {
            ctx.fillStyle = '#b8323a';
            ctx.beginPath(); ctx.arc(0, 24, 3, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          chainLinks(ctx, pts, 3.2, '#f0c552');
          ctx.fillStyle = gold;
          ctx.beginPath(); ctx.arc(0, 18, 6, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#8e6014'; ctx.stroke();
        }
        if (stones) {
          for (let i = 2; i < pts.length - 2; i += 3) gem(ctx, pts[i][0], pts[i][1] + 6, 3, i % 2 ? '#c8243c' : '#f4f0e0');
        }
      }
    }

    if (reveal && reveal.core) {
      // a filed notch showing the brass inside
      ctx.fillStyle = '#b8733a';
      ctx.beginPath(); ctx.ellipse(p.kind === 'bangle' ? -30 : 24, p.kind === 'bangle' ? 12 : 4, 6, 3.5, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6e3f1a'; ctx.lineWidth = 1; ctx.stroke();
    }
    if (reveal && plated) {
      ctx.fillStyle = '#b8733a';
      ctx.beginPath(); ctx.ellipse(6, 2, 7, 4, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f6dc7a'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- tools ----------

  function brassMetal(ctx, x0, y0, x1, y1) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#f4d98a');
    g.addColorStop(0.45, '#c9973f');
    g.addColorStop(1, '#7d5a1c');
    return g;
  }

  // settle: seconds since the piece was put on the scale, or null
  function drawScale(ctx, x, y, reading, precise, settle, t) {
    let tilt = 0;
    if (settle != null && settle < 2.2) {
      tilt = Math.sin(settle * 11) * 0.16 * Math.exp(-settle * 2.2);
    } else if (reading == null) {
      tilt = Math.sin(t * 1.3) * 0.008;
    }
    ctx.save();
    ctx.translate(x, y);
    // shadow and base
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 12, 52, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = brassMetal(ctx, -48, 0, 48, 12);
    ctx.beginPath();
    ctx.moveTo(-46, 10); ctx.lineTo(-38, 0); ctx.lineTo(38, 0); ctx.lineTo(46, 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6e4e18';
    ctx.fillRect(-46, 9, 92, 3);

    // column
    ctx.fillStyle = brassMetal(ctx, -6, 0, 6, 0);
    ctx.fillRect(-5, -92, 10, 92);
    ctx.fillStyle = 'rgba(255, 245, 200, 0.5)';
    ctx.fillRect(-3, -90, 2, 88);
    ctx.fillStyle = brassMetal(ctx, -12, 0, 12, 0);
    ctx.beginPath(); ctx.ellipse(0, -40, 11, 5, 0, 0, Math.PI * 2); ctx.fill();

    // dial plate behind the beam with a needle
    ctx.fillStyle = '#f6ecd2';
    ctx.beginPath(); ctx.arc(0, -92, 15, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = '#6b4a1a'; ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i++) {
      const a = -Math.PI / 2 + i * 0.2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 11, -92 + Math.sin(a) * 11); ctx.lineTo(Math.cos(a) * 14, -92 + Math.sin(a) * 14); ctx.stroke();
    }

    ctx.save();
    ctx.translate(0, -92);
    // needle
    ctx.rotate(tilt * 3);
    ctx.strokeStyle = '#9e2f24';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -14); ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(0, -92);
    ctx.rotate(tilt);
    // beam
    ctx.fillStyle = brassMetal(ctx, 0, -5, 0, 5);
    ctx.beginPath();
    ctx.moveTo(-86, -3); ctx.lineTo(-20, -5); ctx.lineTo(0, -7); ctx.lineTo(20, -5); ctx.lineTo(86, -3);
    ctx.lineTo(86, 3); ctx.lineTo(-86, 3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6e4e18'; ctx.lineWidth = 1; ctx.stroke();

    for (const s of [-1, 1]) {
      const px = s * 78;
      // chains
      ctx.strokeStyle = '#d9b766';
      ctx.lineWidth = 1.2;
      for (const k of [-1, 0, 1]) {
        ctx.beginPath(); ctx.moveTo(px, 2); ctx.lineTo(px + k * 22, 44); ctx.stroke();
      }
      // pan
      const pan = ctx.createLinearGradient(0, 40, 0, 54);
      pan.addColorStop(0, '#f0cd7a');
      pan.addColorStop(1, '#9a6f24');
      ctx.fillStyle = pan;
      ctx.beginPath();
      ctx.moveTo(px - 26, 44);
      ctx.quadraticCurveTo(px, 60, px + 26, 44);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6e4e18'; ctx.lineWidth = 1; ctx.stroke();
      if (s < 0 && reading != null) {
        // the piece on the left pan
        ctx.fillStyle = '#e8b93c';
        ctx.beginPath(); ctx.ellipse(px, 42, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (s > 0 && reading != null && !precise) {
        // brass weights on the right pan
        ctx.fillStyle = brassMetal(ctx, px - 8, 30, px + 8, 44);
        ctx.fillRect(px - 7, 32, 14, 11);
        ctx.fillRect(px - 4, 26, 8, 6);
      }
    }
    ctx.restore();

    // pivot
    ctx.fillStyle = '#f0cd7a';
    ctx.beginPath(); ctx.arc(0, -92, 4, 0, Math.PI * 2); ctx.fill();

    if (precise) {
      // electronic scale beside the balance
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(78, 10, 34, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d8d4cc';
      rr(ctx, 50, -16, 58, 26, 4); ctx.fill();
      ctx.fillStyle = '#eeece6';
      rr(ctx, 46, -24, 66, 10, 3); ctx.fill();
      ctx.fillStyle = '#14241c';
      ctx.fillRect(58, -10, 42, 14);
      ctx.fillStyle = '#8dffb0';
      ctx.font = '700 11px monospace';
      ctx.textAlign = 'center';
      const shown = reading != null ? (settle != null && settle < 0.9 ? (reading * Math.min(1, settle / 0.9)).toFixed(2) : reading.toFixed(2)) : '0.00';
      ctx.fillText(shown, 79, 1);
    }
    ctx.restore();
  }

  function drawTouchstone(ctx, x, y, streak, plated, progress) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(x, y + 14, 48, 6, 0, 0, Math.PI * 2); ctx.fill();
    const stone = ctx.createLinearGradient(0, y - 16, 0, y + 14);
    stone.addColorStop(0, '#3a3a3c');
    stone.addColorStop(0.3, '#1d1c1e');
    stone.addColorStop(1, '#0e0d0f');
    ctx.fillStyle = stone;
    rr(ctx, x - 46, y - 16, 92, 30, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    rr(ctx, x - 40, y - 13, 80, 4, 2); ctx.fill();
    if (streak) {
      const p = Math.max(0, Math.min(1, progress == null ? 1 : progress));
      const x0 = x - 32, x1 = x0 + 62 * p;
      ctx.lineCap = 'round';
      ctx.strokeStyle = plated ? '#b8733a' : streak;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x0, y + 4); ctx.lineTo(x1, y - 1); ctx.stroke();
      ctx.strokeStyle = plated ? 'rgba(230, 170, 120, 0.5)' : 'rgba(255, 240, 180, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, y + 2); ctx.lineTo(x1, y - 3); ctx.stroke();
      if (p < 1) {
        // the touch needle rubbing the stone
        ctx.strokeStyle = '#d4aa55';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x1, y - 2); ctx.lineTo(x1 + 22, y - 30); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // karat reading to streak colour: lower karat streaks look paler and redder
  function streakColor(karat) {
    if (karat == null) return '#e6bd4c';
    const k = Math.max(18, Math.min(24, karat));
    const f = (k - 18) / 6;
    const r = Math.round(214 + 22 * f), gg = Math.round(150 + 50 * f), b = Math.round(70 + 10 * f);
    return 'rgb(' + r + ',' + gg + ',' + b + ')';
  }

  function drawAcidBottle(ctx, x, y, fizz) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(x, y + 2, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
    const glass = ctx.createLinearGradient(x - 13, 0, x + 13, 0);
    glass.addColorStop(0, 'rgba(255,255,255,0.75)');
    glass.addColorStop(0.4, 'rgba(215, 235, 235, 0.55)');
    glass.addColorStop(1, 'rgba(150, 180, 185, 0.7)');
    ctx.fillStyle = glass;
    rr(ctx, x - 13, y - 36, 26, 36, 6); ctx.fill();
    ctx.fillStyle = 'rgba(214, 186, 60, 0.85)';
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 20); ctx.lineTo(x + 10, y - 20); ctx.lineTo(x + 10, y - 5); ctx.lineTo(x - 10, y - 5);
    ctx.fill();
    ctx.fillStyle = '#2e2218';
    rr(ctx, x - 6, y - 50, 12, 15, 3); ctx.fill();
    ctx.fillStyle = '#a8322a';
    ctx.fillRect(x - 4, y - 58, 8, 9);
    ctx.fillStyle = '#fbf4e4';
    ctx.fillRect(x - 10, y - 16, 20, 10);
    ctx.fillStyle = '#5a3a1a';
    ctx.font = '700 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ACID', x, y - 8);
    ctx.restore();
    if (fizz != null && fizz < 1.6) drawFizz(ctx, x - 44, y - 4, fizz);
  }

  function drawFizz(ctx, x, y, t) {
    ctx.save();
    ctx.fillStyle = 'rgba(230, 210, 120, 0.75)';
    ctx.beginPath(); ctx.ellipse(x, y, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
    const r = mulberry(4);
    for (let i = 0; i < 14; i++) {
      const life = (t * 1.4 + r()) % 1;
      const bx = x + (r() - 0.5) * 24;
      const by = y - life * 26 - r() * 4;
      ctx.globalAlpha = (1 - life) * Math.max(0, 1 - t / 1.6);
      ctx.strokeStyle = '#fffbe0';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(bx, by, 1.5 + r() * 2.5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function drawLoupe(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(x + 6, y + 16, 24, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a2a2a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 11, y + 1); ctx.lineTo(x + 30, y + 18); ctx.stroke();
    ctx.strokeStyle = '#b9b2a4';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y - 12, 16, 0, Math.PI * 2); ctx.stroke();
    const lens = ctx.createRadialGradient(x - 5, y - 17, 2, x, y - 12, 15);
    lens.addColorStop(0, 'rgba(235, 250, 255, 0.85)');
    lens.addColorStop(1, 'rgba(140, 190, 215, 0.55)');
    ctx.fillStyle = lens;
    ctx.beginPath(); ctx.arc(x, y - 12, 14, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawBillPaper(ctx, x, y, w, h, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle || 0);
    ctx.shadowColor = 'rgba(40, 20, 8, 0.3)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#fbf6e8';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#c9a877';
    ctx.lineWidth = 1;
    ctx.strokeRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6);
    ctx.fillStyle = '#9e2f24';
    ctx.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, 4);
    ctx.restore();
  }

  function drawDisplayCase(ctx, x, y, w, h) {
    // Small glass case on the counter with rings on a tray.
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(x + w / 2, y + h + 3, w / 2, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a1f2a';
    ctx.fillRect(x + 4, y + h - 16, w - 8, 12);
    for (let i = 0; i < 5; i++) {
      const rx = x + 16 + i * ((w - 32) / 4);
      ctx.strokeStyle = '#f0c552'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(rx, y + h - 14, 5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = i % 2 ? '#c8243c' : '#f4f0e0';
      ctx.beginPath(); ctx.arc(rx, y + h - 20, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    const glass = ctx.createLinearGradient(x, y, x + w, y + h);
    glass.addColorStop(0, 'rgba(230, 245, 250, 0.30)');
    glass.addColorStop(0.5, 'rgba(230, 245, 250, 0.08)');
    glass.addColorStop(1, 'rgba(230, 245, 250, 0.25)');
    ctx.fillStyle = glass;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(x + 8, y + h); ctx.lineTo(x + 30, y); ctx.lineTo(x + 40, y); ctx.lineTo(x + 18, y + h);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c9973f';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  root.SarafArt = {
    drawShop, drawCustomer, drawPiece, drawScale, drawTouchstone, drawAcidBottle, drawLoupe,
    drawBillPaper, drawDisplayCase, streakColor, hashStr, look
  };
})(window);
