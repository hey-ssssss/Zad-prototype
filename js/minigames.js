/* Mini-games on the station screen while the meal heats. Each order gets one at random:
 * Food Pop · Hungry Snake · Colour Sort · Catch the Food · Memory Match.
 * State lives here; the station's preparing timer calls tick() every 120 ms. */
(function () {
  'use strict';
  const FOODS = ['🍔', '🍕', '🥗', '🍩', '🍉'];
  const FILL = ['#E76F51', '#F4A261', '#E9C46A', '#2A9D8F', '#6A8EAE', '#9B5DE5'];
  const TYPES = ['pop', 'snake', 'sort', 'catch', 'memory'];
  const NAMES = { pop: ['Food Pop', 'فقّع الأكل'], snake: ['Hungry Snake', 'الثعبان الجوعان'], sort: ['Colour Sort', 'رتّب الألوان'], catch: ['Catch the Food', 'التقط الأكل'], memory: ['Memory Match', 'لعبة الذاكرة'] };
  const HOW = {
    pop: ['Tap 2 or more matching foods next to each other to pop them', 'اضغط على أكلتين أو أكثر من نفس النوع جنب بعض عشان تفقعهم'],
    snake: ['Swipe on the board, or tap where you want the snake to go', 'اسحب بإصبعك على اللوحة، أو اضغط وين تبي الثعبان يروح'],
    sort: ['Tap a tube, then tap another to move the top ball — make every tube one colour', 'اضغط على أنبوب وبعدين على أنبوب ثاني عشان تنقل الكورة — خل كل أنبوب لون واحد'],
    catch: ['Drag the steel box with your finger to catch food — avoid plastic!', 'اسحب العبوة الستيل بإصبعك والتقط الأكل — وابعد عن البلاستيك!'],
    memory: ['Flip two cards at a time and find all the matching pairs', 'اقلب كرتين كل مرة ولاقِ كل الأزواج المتشابهة']
  };
  const rnd = (n) => Math.floor(Math.random() * n);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let S = null;
  let lastType = null;
  let ar = false;
  const L = (pair) => pair[ar ? 1 : 0];
  const prepping = () => window.KIOSK && window.KIOSK.K1.screen === 'prep' && S;
  const rerender = () => { if (prepping()) APP.rerender(); };

  /* ---------- Food Pop ---------- */
  const PW = 7; const PH = 5;
  function popGroup(i) {
    const v = S.cells[i]; const seen = new Set([i]); const st = [i];
    while (st.length) {
      const k = st.pop(); const x = k % PW; const y = Math.floor(k / PW);
      [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(([a, b]) => {
        if (a < 0 || b < 0 || a >= PW || b >= PH) return;
        const j = b * PW + a;
        if (!seen.has(j) && S.cells[j] === v) { seen.add(j); st.push(j); }
      });
    }
    return [...seen];
  }
  function popEnsure() {
    for (let i = 0; i < S.cells.length; i++) if (popGroup(i).length > 1) return;
    S.cells = Array.from({ length: PW * PH }, () => rnd(FOODS.length)); popEnsure();
  }
  function popAt(i) {
    const grp = popGroup(i);
    if (grp.length < 2) return false;
    grp.forEach((k) => { S.cells[k] = null; });
    S.fresh = [];
    for (let x = 0; x < PW; x++) {
      const col = []; for (let y = PH - 1; y >= 0; y--) { const v = S.cells[y * PW + x]; if (v !== null) col.push(v); }
      for (let y = PH - 1, n = 0; y >= 0; y--, n++) { const k = y * PW + x; if (n < col.length) S.cells[k] = col[n]; else { S.cells[k] = rnd(FOODS.length); S.fresh.push(k); } }
    }
    S.score += grp.length * (grp.length - 1) * 5;
    S.msg = grp.length >= 6 ? L(['Amazing! 🔥', 'رهيب! 🔥']) : grp.length >= 4 ? L(['Nice! ✨', 'حلو! ✨']) : '';
    popEnsure();
    return true;
  }

  /* ---------- Hungry Snake ---------- */
  const SW = 16; const SH = 10;
  function snakeFood() {
    let p; do { p = { x: rnd(SW), y: rnd(SH) }; } while (S.body.some((b) => b.x === p.x && b.y === p.y));
    S.food = p; S.foodE = FOODS[rnd(FOODS.length)];
  }
  function snakeStep() {
    if (S.auto) {
      const h = S.body[0]; const opts = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }].filter((d) => !(d.x === -S.dir.x && d.y === -S.dir.y));
      const safe = opts.filter((d) => { const nx = (h.x + d.x + SW) % SW; const ny = (h.y + d.y + SH) % SH; return !S.body.some((b) => b.x === nx && b.y === ny); });
      const pick = (safe.length ? safe : opts).sort((a, b) => (Math.abs(h.x + a.x - S.food.x) + Math.abs(h.y + a.y - S.food.y)) - (Math.abs(h.x + b.x - S.food.x) + Math.abs(h.y + b.y - S.food.y)))[0];
      S.next = pick;
    }
    S.dir = S.next;
    const h = S.body[0];
    const n = { x: (h.x + S.dir.x + SW) % SW, y: (h.y + S.dir.y + SH) % SH };
    if (S.body.some((b) => b.x === n.x && b.y === n.y)) { S.body = S.body.slice(0, 3); S.msg = L(['Ouch! Try again 🐍', 'أوف! جرّب مرة ثانية 🐍']); return; }
    S.body.unshift(n);
    if (n.x === S.food.x && n.y === S.food.y) { S.score += 10; S.msg = S.body.length % 5 === 0 ? L(['Growing! 🐍', 'قاعد يكبر! 🐍']) : ''; snakeFood(); } else S.body.pop();
  }
  function turn(d) {
    const map = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const v = map[d]; if (!v) return;
    if (v.x === -S.dir.x && v.y === -S.dir.y) return;
    S.next = v; S.auto = false;
  }

  /* ---------- Colour Sort: tubes of mixed balls, sort them so each tube holds one colour ---------- */
  const CAP = 4;
  const BALL = ['#E63946', '#3A86FF', '#FFBE0B', '#2DB36F', '#9B5DE5'];
  function initSort(keep) {
    const nCol = keep && S.rounds >= 2 ? 4 : 3;
    let balls; let tubes;
    do {
      balls = []; for (let c = 0; c < nCol; c++) for (let k = 0; k < CAP; k++) balls.push(c);
      for (let i = balls.length - 1; i > 0; i--) { const j = rnd(i + 1); [balls[i], balls[j]] = [balls[j], balls[i]]; }
      tubes = []; for (let t = 0; t < nCol; t++) tubes.push(balls.slice(t * CAP, t * CAP + CAP));
    } while (tubes.some((t) => t.every((b) => b === t[0])));
    tubes.push([], []);
    S.tubes = tubes; S.sel = -1; S.moves = 0; S.won = false; if (!keep) S.rounds = 0;
  }
  const sorted = () => S.tubes.every((t) => t.length === 0 || (t.length === CAP && t.every((b) => b === t[0])));
  function canPour(a, b) {
    const A = S.tubes[a]; const B = S.tubes[b];
    return a !== b && A.length > 0 && B.length < CAP && (B.length === 0 || B[B.length - 1] === A[A.length - 1]);
  }
  function pour(a, b) {
    if (!canPour(a, b)) return false;
    const A = S.tubes[a]; const B = S.tubes[b]; const c = A[A.length - 1];
    while (A.length && A[A.length - 1] === c && B.length < CAP) B.push(A.pop());
    S.moves += 1; S.score += 5;
    if (sorted()) {
      S.won = true; S.rounds += 1; S.score += 50;
      S.msg = L(['Sorted! 🎉 +50', 'رتبتها! 🎉 +٥٠']);
      setTimeout(() => { if (prepping() && S.type === 'sort') { initSort(true); S.msg = ''; rerender(); } }, 1500);
    } else S.msg = '';
    return true;
  }
  function tapTube(i) {
    if (S.won) return false;
    if (S.sel < 0) { if (!S.tubes[i].length) return false; S.sel = i; return true; }
    if (S.sel === i) { S.sel = -1; return true; }
    const from = S.sel; S.sel = -1;
    if (!pour(from, i)) { if (S.tubes[i].length) S.sel = i; }
    return true;
  }

  /* ---------- Catch the Food ---------- */
  function catchStep() {
    S.t += 1;
    if (S.t % 9 === 0) S.items.push({ x: 0.1 + Math.random() * 0.8, y: -0.05, e: Math.random() < 0.2 ? '🧴' : FOODS[rnd(FOODS.length)], v: 0.011 + Math.random() * 0.008 });
    if (S.auto) { const tgt = S.items.filter((it) => it.e !== '🧴').sort((a, b) => b.y - a.y)[0]; if (tgt) S.x += Math.max(-0.05, Math.min(0.05, tgt.x - S.x)); }
    S.items.forEach((it) => { it.y += it.v; });
    S.items = S.items.filter((it) => {
      if (it.y >= 0.8 && it.y < 0.97 && Math.abs(it.x - S.x) < 0.14) {
        if (it.e === '🧴') { S.score = Math.max(0, S.score - 5); S.msg = L(['No plastic! −5', 'لا للبلاستيك! −٥']); } else { S.score += 5; S.msg = ''; }
        S.flash = { e: it.e === '🧴' ? '✖' : '+5', x: it.x, t: 6 };
        return false;
      }
      return it.y < 1.05;
    });
    if (S.flash) { S.flash.t -= 1; if (S.flash.t <= 0) S.flash = null; }
  }
  const moveBox = (dx) => { S.x = Math.max(0.08, Math.min(0.92, S.x + dx)); S.auto = false; };

  /* ---------- Memory Match ---------- */
  function initMemory() {
    const set = ['🍔', '🍕', '🥗', '🍩', '🍉', '🌯'];
    const deck = set.concat(set);
    for (let i = deck.length - 1; i > 0; i--) { const j = rnd(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    S.cards = deck; S.open = []; S.found = []; S.lock = false; S.tries = 0;
  }
  function flip(i) {
    if (S.lock || S.open.includes(i) || S.found.includes(i)) return false;
    S.open.push(i);
    if (S.open.length === 2) {
      S.tries += 1;
      const [a, b] = S.open;
      if (S.cards[a] === S.cards[b]) {
        S.found.push(a, b); S.open = []; S.score += 20; S.msg = L(['Match! ✨', 'صح! ✨']);
        if (S.found.length === S.cards.length) { S.msg = L(['All pairs found! 🎉', 'لقيت كل الأزواج! 🎉']); setTimeout(() => { if (prepping() && S.type === 'memory') { initMemory(); rerender(); } }, 1600); }
      } else {
        S.lock = true; S.msg = '';
        setTimeout(() => { if (!S || S.type !== 'memory') return; S.open = []; S.lock = false; rerender(); }, 750);
      }
    }
    return true;
  }

  const INIT = {
    pop() { S.cells = Array.from({ length: PW * PH }, () => rnd(FOODS.length)); S.fresh = []; popEnsure(); },
    snake() { S.body = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }]; S.dir = { x: 1, y: 0 }; S.next = S.dir; S.t = 0; snakeFood(); },
    sort() { initSort(); },
    catch() { S.x = 0.5; S.items = []; S.t = 0; S.flash = null; },
    memory() { initMemory(); }
  };

  function start(type) {
    if (!type) { let t; do { t = TYPES[rnd(TYPES.length)]; } while (t === lastType); type = t; }
    lastType = type;
    S = { type, score: 0, msg: '', auto: false };
    INIT[type]();
  }

  /* ---------- canvas drawing (snake, catch) ---------- */
  function draw() {
    const cv = document.querySelector('.mg-cv');
    if (!cv || !S) return;
    const g = cv.getContext('2d'); const W = cv.width; const H = cv.height;
    g.clearRect(0, 0, W, H);
    if (S.type === 'snake') {
      const cw = W / SW; const ch = H / SH;
      g.fillStyle = '#EEF3E6'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#E3EBD7';
      for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if ((x + y) % 2) g.fillRect(x * cw, y * ch, cw, ch);
      g.font = `${Math.floor(ch * 0.85)}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(S.foodE, S.food.x * cw + cw / 2, S.food.y * ch + ch / 2 + 1);
      S.body.forEach((b, i) => {
        g.fillStyle = i === 0 ? '#2E4A27' : i % 2 ? '#4E7A40' : '#5C8A4C';
        const p = i === 0 ? 1 : 2;
        g.beginPath(); g.roundRect(b.x * cw + p, b.y * ch + p, cw - p * 2, ch - p * 2, 6); g.fill();
        if (i === 0) { g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x * cw + cw * 0.35, b.y * ch + ch * 0.38, 2.4, 0, 7); g.arc(b.x * cw + cw * 0.65, b.y * ch + ch * 0.38, 2.4, 0, 7); g.fill(); }
      });
    } else if (S.type === 'catch') {
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#E4F0F4'); sky.addColorStop(1, '#F5F2E8');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.font = '28px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      S.items.forEach((it) => g.fillText(it.e, it.x * W, it.y * H));
      const bw = W * 0.24; const bx = S.x * W - bw / 2; const by = H * 0.84;
      const steel = g.createLinearGradient(bx, 0, bx + bw, 0); steel.addColorStop(0, '#8E979A'); steel.addColorStop(0.45, '#F3F6F7'); steel.addColorStop(1, '#7F888B');
      g.fillStyle = steel; g.beginPath(); g.roundRect(bx, by, bw, H * 0.13, 8); g.fill();
      g.fillStyle = '#3D5A33'; g.fillRect(bx, by + H * 0.045, bw, H * 0.045);
      g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.fillText('ZAD', S.x * W, by + H * 0.068);
      if (S.flash) { g.font = 'bold 20px sans-serif'; g.fillStyle = S.flash.e === '✖' ? '#C0392B' : '#2E7D32'; g.fillText(S.flash.e, S.flash.x * W, H * 0.72); }
    }
  }

  let tickN = 0;
  function tick() {
    if (!S) return;
    tickN += 1;
    if (S.type === 'snake' && tickN % 3 === 0) snakeStep();
    if (S.type === 'catch') catchStep();
    draw();
    const sc = document.querySelector('.game-score b'); if (sc) sc.textContent = S.score;
    const m = document.querySelector('.game-combo'); if (m && (S.type === 'snake' || S.type === 'catch')) m.textContent = S.msg || '';
  }

  // the guided tour plays by itself
  function auto() {
    if (!prepping()) return;
    if (S.type === 'snake' || S.type === 'catch') { S.auto = true; return; }
    if (S.type === 'pop') { let best = -1; let size = 1; for (let i = 0; i < S.cells.length; i++) { const n = popGroup(i).length; if (n > size) { size = n; best = i; } } if (best >= 0 && popAt(best)) rerender(); }
    if (S.type === 'sort') {
      if (S.won) return;
      const moves = [];
      S.tubes.forEach((_, a) => S.tubes.forEach((__, b) => { if (canPour(a, b)) moves.push([a, b]); }));
      // prefer moves onto the same colour, then into an empty tube from a mixed one
      const good = moves.filter(([a, b]) => S.tubes[b].length > 0);
      const pick = (good.length ? good : moves)[rnd((good.length ? good : moves).length || 1)];
      if (pick && pour(pick[0], pick[1])) rerender();
    }
    if (S.type === 'memory') {
      if (S.lock) return;
      const seenPair = (() => { for (let i = 0; i < S.cards.length; i++) { if (S.found.includes(i)) continue; for (let j = i + 1; j < S.cards.length; j++) if (!S.found.includes(j) && S.cards[i] === S.cards[j]) return [i, j]; } return null; })();
      if (seenPair) { const k = S.open.length === 1 ? (S.cards[S.open[0]] === S.cards[seenPair[0]] ? seenPair[1] : seenPair[0]) : (Math.random() < 0.5 ? seenPair[0] : rnd(S.cards.length)); if (flip(k)) rerender(); }
    }
  }

  function render(isAr) {
    ar = !!isAr;
    if (!S) start();
    const head = `<div class="game-head"><b>🎮 ${L(NAMES[S.type])}</b><span class="game-score">${L(['Score', 'النقاط'])}: <b>${S.score}</b> <i class="game-combo">${esc(S.msg || '')}</i></span></div>`;
    let body = '';
    if (S.type === 'pop') {
      body = `<div class="game-board" dir="ltr" style="grid-template-columns:repeat(${PW},1fr)">${S.cells.map((v, i) => `<button class="gc c${v} ${S.fresh.includes(i) ? 'fresh' : ''}" data-act="mgPop" data-i="${i}" aria-label="${FOODS[v]}">${FOODS[v]}</button>`).join('')}</div>`;
    } else if (S.type === 'snake') {
      body = `<div class="mg-row"><canvas class="mg-cv snake" width="340" height="212"></canvas>
        <div class="mg-pad" dir="ltr"><span></span><button data-act="mgDir" data-d="up">▲</button><span></span><button data-act="mgDir" data-d="left">◀</button><span></span><button data-act="mgDir" data-d="right">▶</button><span></span><button data-act="mgDir" data-d="down">▼</button><span></span></div></div>`;
    } else if (S.type === 'sort') {
      body = `<div class="sort-board" dir="ltr">${S.tubes.map((t, i) => `<button class="tube ${S.sel === i ? 'sel' : ''} ${t.length === CAP && t.every((b) => b === t[0]) ? 'done' : ''}" data-act="mgTube" data-i="${i}" aria-label="tube ${i + 1}">${Array.from({ length: CAP }, (_, k) => { const b = t[CAP - 1 - k]; return `<i class="${b === undefined ? 'empty' : ''}" style="${b === undefined ? '' : `background:${BALL[b]}`}"></i>`; }).join('')}</button>`).join('')}</div>
        <div class="sort-info">${L(['Moves', 'الحركات'])}: <b>${S.moves}</b>${S.rounds ? ` · ${L(['Rounds', 'الجولات'])}: <b>${S.rounds}</b>` : ''}</div>`;
    } else if (S.type === 'catch') {
      body = `<div class="mg-row"><button class="mg-side" data-act="mgMove" data-d="-1">◀</button><canvas class="mg-cv catch" width="340" height="210"></canvas><button class="mg-side" data-act="mgMove" data-d="1">▶</button></div>`;
    } else if (S.type === 'memory') {
      body = `<div class="mem-board" dir="ltr">${S.cards.map((e, i) => { const up = S.open.includes(i) || S.found.includes(i); return `<button class="mem ${up ? 'up' : ''} ${S.found.includes(i) ? 'got' : ''}" data-act="mgFlip" data-i="${i}">${up ? e : '<span>Z</span>'}</button>`; }).join('')}</div>`;
    }
    return `<div class="game mg-${S.type}">${head}${body}<div class="game-how">${L(HOW[S.type])} · <button class="link-btn" data-act="mgNext">🎲 ${L(['Another game', 'لعبة ثانية'])}</button></div></div>`;
  }

  UI.act({
    mgPop(el) { if (prepping() && S.type === 'pop' && popAt(Number(el.dataset.i))) rerender(); else { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } },
    mgDir(el) { if (prepping() && S.type === 'snake') turn(el.dataset.d); },
    mgTube(el) { if (prepping() && S.type === 'sort' && tapTube(Number(el.dataset.i))) rerender(); },
    mgMove(el) { if (prepping() && S.type === 'catch') moveBox(Number(el.dataset.d) * 0.12); },
    mgFlip(el) { if (prepping() && S.type === 'memory' && flip(Number(el.dataset.i))) rerender(); },
    mgNext() { if (!prepping()) return; start(); rerender(); }
  });
  /* touch: swipe or tap the snake board; drag the catch box with a finger */
  let touch = null;
  const inCanvas = (e) => e.target && e.target.closest && e.target.closest('.mg-cv');
  const aim = (cv, e) => { const r = cv.getBoundingClientRect(); S.x = Math.max(0.08, Math.min(0.92, (e.clientX - r.left) / r.width)); S.auto = false; };
  document.addEventListener('pointerdown', (e) => {
    const cv = inCanvas(e); if (!cv || !prepping()) return;
    touch = { x: e.clientX, y: e.clientY, cv };
    if (S.type === 'catch') aim(cv, e);
    e.preventDefault();
  });
  document.addEventListener('pointermove', (e) => { if (touch && prepping() && S.type === 'catch') { aim(touch.cv, e); e.preventDefault(); } });
  document.addEventListener('pointerup', (e) => {
    if (!touch) return;
    const t0 = touch; touch = null;
    if (!prepping() || S.type !== 'snake') return;
    const dx = e.clientX - t0.x; const dy = e.clientY - t0.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 18) { turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); return; }
    // a tap: turn towards the finger, relative to the snake's head
    const r = t0.cv.getBoundingClientRect(); const h = S.body[0];
    const hx = r.left + ((h.x + 0.5) / SW) * r.width; const hy = r.top + ((h.y + 0.5) / SH) * r.height;
    const tx = e.clientX - hx; const ty = e.clientY - hy;
    if (S.dir.x !== 0) turn(ty < 0 ? 'up' : 'down'); else turn(tx < 0 ? 'left' : 'right');
  });
  document.addEventListener('keydown', (e) => {
    if (!prepping()) return;
    const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
    if (!k) return;
    if (S.type === 'snake') { turn(k); e.preventDefault(); }
    if (S.type === 'catch' && (k === 'left' || k === 'right')) { moveBox(k === 'left' ? -0.1 : 0.1); e.preventDefault(); }
  });

  window.MINIGAMES = { start, tick, render, auto, TYPES, get current() { return S ? S.type : null; }, get state() { return S; } };
})();
