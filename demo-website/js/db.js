/* Zad | زاد — shared data layer and business rules.
 * Every interface (customer site, Machine 1, Machine 2, food truck and admin dashboards)
 * reads and writes this one store, so the prototype behaves like a single system.
 * Storage: the browser's localStorage (shared by every tab on this computer).
 * Payments, refunds, hardware sensors and cleaning are SIMULATED. */
(function () {
  'use strict';

  const VERSION = 9;
  const KEY = 'zad_db_v4';
  const SESSION_KEY = 'zad_session_v3';

  /* The three stainless-steel container types. Each dish says which one it is served in. */
  const BOX_TYPES = {
    rect: { en: 'Rectangular container', ar: 'علبة مستطيلة', size: '750 ml', label: 'Rectangular steel container 750 ml', forEn: 'Burgers, shawarma, sandwiches, pasta, pizza', forAr: 'البرغر والشاورما والساندويتشات والباستا والبيتزا' },
    bowl: { en: 'Steel bowl', ar: 'صحن دائري', size: '900 ml', label: 'Round steel bowl 900 ml', forEn: 'Rice, salads and dishes with sauce', forAr: 'الرز والسلطات والوجبات اللي فيها صلصات' },
    mini: { en: 'Mini container', ar: 'علبة صغيرة', size: '350 ml', label: 'Mini steel container 350 ml', forEn: 'Cakes, tiramisu, cold desserts and fruit', forAr: 'الكيك والتيراميسو والحلويات الباردة والفواكه' }
  };
  const BOX_BY_CATEGORY = { Rice: 'bowl', Salads: 'bowl', Seafood: 'bowl', Breakfast: 'bowl', Sweets: 'mini', Fruit: 'mini' };
  const boxKind = (c) => c.kind || (/round|bowl/i.test(c.type || '') ? 'bowl' : /mini/i.test(c.type || '') ? 'mini' : 'rect');
  const itemBox = (m) => m.box || BOX_BY_CATEGORY[m.category] || 'rect';

  const DEFAULT_CONFIG = {
    packagingFee: 5,      // QAR charged per reusable container
    deposit: 5,           // QAR refunded on every return (the full packaging deposit)
    rewardAfter: 5,       // returns needed before the reward
    rewardBonus: 5,       // QAR off the 6th meal, paid back with that meal's return
    adRevenueMonthly: 1000,
    gramsPerSingleUse: 28, // assumed weight of one single-use container + lid (estimate)
    singleUseCost: 0.75,   // assumed cost of one disposable container for a truck (QAR)
    maxCycles: 300         // container retired at inspection after this many uses
  };

  const PLANS = {
    Basic: { price: 300, included: 500 },
    Standard: { price: 600, included: 1500 },
    Premium: { price: 900, included: 3000 }
  };

  // Container lifecycle (brief §20)
  const LIFECYCLE = ['CLEAN_AVAILABLE', 'RESERVED', 'DISPENSED', 'IN_USE', 'RETURNED_DIRTY', 'WASHING', 'SANITISING', 'DRYING', 'INSPECTION'];
  const EXTRA_STATUSES = ['DAMAGED', 'LOST', 'OUT_OF_SERVICE'];
  const CLEAN_FLOW = ['RETURNED_DIRTY', 'WASHING', 'SANITISING', 'DRYING', 'INSPECTION', 'CLEAN_AVAILABLE'];

  // The 7 stages shown on Machine 2 and which container status each one moves to
  const CLEANING_STEPS = [
    { key: 'RESIDUE', label: 'Food residue removal', ar: 'إزالة بقايا الطعام', to: 'WASHING', reading: 'Residue collected · 38 g' },
    { key: 'WASH', label: 'Washing', ar: 'الغسيل', to: null, reading: 'Water 60 °C · detergent 0.2 %' },
    { key: 'RINSE', label: 'Rinsing', ar: 'الشطف', to: null, reading: 'Fresh-water rinse · 45 s' },
    { key: 'SANITISE', label: 'Sanitisation', ar: 'التعقيم', to: 'SANITISING', reading: 'Thermal 82 °C held 30 s ✓' },
    { key: 'DRY', label: 'Drying', ar: 'التجفيف', to: 'DRYING', reading: 'Hot air 70 °C · 90 s' },
    { key: 'INSPECT', label: 'Quality inspection', ar: 'فحص الجودة', to: 'INSPECTION', reading: 'Visual + residue sensor: pass' },
    { key: 'READY', label: 'Ready for redistribution', ar: 'جاهز لإعادة التوزيع', to: 'CLEAN_AVAILABLE', reading: 'Moved to clean storage' }
  ];

  const ORDER_FLOW = {
    PENDING: ['ACCEPTED', 'CANCELLED'],
    ACCEPTED: ['PREPARING', 'CANCELLED'],
    PREPARING: ['READY'],
    READY: ['COMPLETED'],
    COMPLETED: [],
    CANCELLED: []
  };

  let db = null;
  let clockOverride = null;
  let silent = false;
  const listeners = new Set();

  class ZadError extends Error { constructor(m) { super(m); this.name = 'ZadError'; } }
  const fail = (m) => { throw new ZadError(m); };
  const now = () => (clockOverride != null ? clockOverride : Date.now());
  const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rid = (n = 6) => Array.from({ length: n }, () => ALPH[Math.floor(Math.random() * ALPH.length)]).join('');
  const newId = (p) => `${p}-${rid(6)}`;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------------- persistence ---------------- */
  function persist() {
    if (silent) return;
    db.updatedAt = now();
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { console.warn('Zad: could not save', e); }
    listeners.forEach((fn) => fn('local'));
  }

  function readStored() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }

  function load() {
    const d = readStored();
    if (!d || d.version !== VERSION) { db = buildSeed(); persist(); } else { db = d; }
    return db;
  }

  // Run a change as one all-or-nothing transaction (refunds + loyalty are atomic)
  function tx(fn) {
    if (!silent) { // pick up changes made in other tabs first (skipped while building demo data)
      const fresh = readStored();
      if (fresh && fresh.version === VERSION) db = fresh;
    }
    const snapshot = JSON.stringify(db);
    try {
      const out = fn();
      persist();
      return out;
    } catch (e) {
      db = JSON.parse(snapshot);
      throw e;
    }
  }

  window.addEventListener('storage', (e) => {
    if (e.key === KEY && e.newValue) {
      try { db = JSON.parse(e.newValue); } catch (err) { return; }
      listeners.forEach((fn) => fn('remote'));
    } else if (e.key === SESSION_KEY) {
      listeners.forEach((fn) => fn('remote'));
    }
  });

  function log(type, msg, meta) {
    db.activity.unshift({ id: newId('L'), at: now(), type, msg, meta: meta || null });
    if (db.activity.length > 500) db.activity.length = 500;
  }

  /* ---------------- SMS: customers need no app — receipts, stamps and offers go to their mobile number ---------------- */
  function smsTo(userId, en, ar, kind) {
    const u = userId ? db.users.find((x) => x.id === userId) : null;
    if (!u || !u.phone) return;
    if (!db.sms) db.sms = [];
    db.sms.push({ id: newId('S'), phone: u.phone, userId: u.id, en, ar, kind: kind || 'info', at: now() });
    if (db.sms.length > 300) db.sms.splice(0, db.sms.length - 300);
  }
  const starsOf = (n, max) => '●'.repeat(Math.min(n, max)) + '○'.repeat(Math.max(0, max - n));
  function sendPromo(en, ar) {
    return tx(() => {
      const users = db.users.filter((u) => u.role === 'customer' && u.phone);
      users.forEach((u) => smsTo(u.id, en, ar, 'promo'));
      log('sms', `Offer sent by SMS to ${users.length} customers`);
      return users.length;
    });
  }

  /* ---------------- lookups ---------------- */
  const find = (col, id) => db[col].find((x) => x.id === id) || null;
  const truck = (id) => find('trucks', id);
  const machine = (id) => find('machines', id);
  const order = (id) => find('orders', id);
  const container = (id) => find('containers', id);
  const user = (id) => find('users', id);
  const orderByCode = (code) => db.orders.find((o) => o.code === code) || null;

  function loyalty(userId) {
    if (!userId) return null;
    if (!db.loyalty[userId]) db.loyalty[userId] = { userId, stamps: 0, lifetimeCycles: 0, rewardsRedeemed: 0, refundsTotal: 0 };
    return db.loyalty[userId];
  }

  function cleanAt(machineId) {
    return db.containers.filter((c) => c.status === 'CLEAN_AVAILABLE' && c.machineId === machineId);
  }

  /* ---------------- session (who is using the customer app) ---------------- */
  function session() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || '{}'); } catch (e) { return {}; }
  }
  function currentUser() {
    const s = session();
    return s.userId ? user(s.userId) : null;
  }
  function signIn(userId) {
    if (userId && !user(userId)) fail('Unknown account');
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: userId || null }));
    listeners.forEach((fn) => fn('local'));
  }
  const normPhone = (p) => String(p || '').replace(/\D/g, '').slice(-8);
  function findUserByPhone(p) {
    const n = normPhone(p);
    return n.length === 8 ? db.users.find((u) => u.phone && normPhone(u.phone) === n) || null : null;
  }
  function createUser({ name, email, phone }) {
    name = String(name || '').trim();
    if (name.length < 2) fail('Please enter your name');
    const ph = phone ? normPhone(phone) : '';
    if (phone && ph.length !== 8) fail('Please enter an 8-digit Qatar mobile number');
    if (ph && findUserByPhone(ph)) fail('This number already has a Zad account');
    return tx(() => {
      const u = { id: newId('U'), role: 'customer', name, email: String(email || '').trim(), phone: ph, cardOnFile: null, createdAt: now(), prefs: { returnReminders: true, rewards: true, offers: false } };
      db.users.push(u);
      loyalty(u.id);
      log('user', `New customer account: ${u.name}`);
      return u;
    });
  }
  // a card paid with at the station is saved to the account, so deposit refunds can go back to it
  function setCardOnFile(userId, label) {
    return tx(() => { const u = user(userId) || fail('Unknown account'); u.cardOnFile = label; });
  }
  /* Paid advertising on the station screens */
  const AD_PLANS = { day: { label: '1 day', labelAr: 'يوم واحد', price: 30, days: 1 }, week: { label: '1 week', labelAr: 'أسبوع', price: 150, days: 7 }, month: { label: '1 month', labelAr: 'شهر', price: 500, days: 30 } };
  function addAd({ business, message, phone, plan, machineId, ownerId }) {
    business = String(business || '').trim().slice(0, 28);
    message = String(message || '').trim().slice(0, 60);
    const p = AD_PLANS[plan] || fail('Choose an advertising plan');
    if (business.length < 2) fail('Enter your business name');
    if (message.length < 4) fail('Write a short ad message');
    if (normPhone(phone).length !== 8) fail('Enter an 8-digit contact number');
    return tx(() => {
      const palette = ['#7A3E1D,#C0642B', '#1F4E6B,#3C8DBC', '#5B2A5E,#A0508F', '#7A5A12,#C99A2E', '#2E4A6A,#5A7FB0'];
      const ad = { id: newId('AD'), business, message, phone: normPhone(phone), plan, price: p.price, machineId: machineId || null, ownerId: ownerId || null, bg: palette[db.ads.length % palette.length], icon: '📣', startsAt: now(), endsAt: now() + p.days * 864e5, paid: true, simulated: true };
      db.ads.push(ad);
      log('ad', `New ad: ${business} · ${p.label} · ${money(p.price)} paid (simulated)`);
      return ad;
    });
  }
  /* ---------------- partner food stock inside each machine ---------------- */
  const stockKey = (machineId, itemId) => `${machineId}|${itemId}`;
  const stockOf = (machineId, itemId) => (db.stock || {})[stockKey(machineId, itemId)] || null;
  function restock(machineId, itemId) {
    return tx(() => {
      const s = stockOf(machineId, itemId) || fail('This item is not stocked in that machine');
      const m = db.menu.find((x) => x.id === itemId);
      const added = s.cap - s.qty;
      s.qty = s.cap; s.restockedAt = now();
      log('stock', `${m ? m.name : itemId} restocked at ${machine(machineId).short} (+${added})`);
      return added;
    });
  }
  function restockTruck(truckId, machineId) {
    return tx(() => {
      let added = 0;
      db.menu.filter((m) => m.truckId === truckId).forEach((m) => { const s = stockOf(machineId, m.id); if (s) { added += s.cap - s.qty; s.qty = s.cap; s.restockedAt = now(); } });
      log('stock', `${truck(truckId).name} refilled everything at ${machine(machineId).short} (+${added})`);
      return added;
    });
  }
  // what a food partner sees: per machine, each dish's stock and how many were sold
  function partnerView(truckId, sinceTs) {
    const t = truck(truckId);
    const items = db.menu.filter((m) => m.truckId === truckId);
    const machines = db.machines.filter((mc) => items.some((m) => stockOf(mc.id, m.id)));
    return machines.map((mc) => {
      const orders = db.orders.filter((o) => o.truckId === truckId && o.dispenserId === mc.id && o.status !== 'CANCELLED');
      const rows = items.map((m) => {
        const s = stockOf(mc.id, m.id);
        const sold = orders.filter((o) => o.createdAt >= sinceTs).reduce((n, o) => n + o.lines.filter((l) => l.menuItemId === m.id).reduce((a, l) => a + l.qty, 0), 0);
        return { item: m, qty: s ? s.qty : 0, cap: s ? s.cap : 0, sold, restockedAt: s ? s.restockedAt : null };
      }).filter((r) => r.cap);
      const revenue = orders.filter((o) => o.createdAt >= sinceTs).reduce((n, o) => n + o.mealSubtotal, 0);
      return { machine: mc, rows, revenue, low: rows.filter((r) => r.qty > 0 && r.qty <= Math.ceil(r.cap * 0.25)).length, out: rows.filter((r) => r.qty === 0).length, truck: t };
    });
  }
  const activeAds = () => (db.ads || []).filter((a) => a.endsAt > now());
  function updatePrefs(userId, prefs) {
    return tx(() => {
      const u = user(userId) || fail('Unknown account');
      u.prefs = Object.assign({}, u.prefs, prefs);
    });
  }

  /* ---------------- ordering (Machine 1 / website) ---------------- */
  function quote({ userId, truckId, items, reusable }) {
    const t = truck(truckId) || fail('Please choose a food truck');
    const lines = [];
    for (const it of items || []) {
      const qty = Math.max(0, Math.floor(Number(it.qty) || 0));
      if (!qty) continue;
      const m = db.menu.find((x) => x.id === it.menuItemId);
      if (!m || m.truckId !== t.id) fail('An item in your cart is not on this menu');
      if (!m.available) fail(`${m.name} is sold out right now`);
      const st = stockOf(t.dispenserId, m.id);
      if (st && st.qty < qty) fail(st.qty ? `Only ${st.qty} × ${m.name} left in this machine` : `${m.name} is sold out in this machine`);
      lines.push({ menuItemId: m.id, name: m.name, emoji: m.emoji, price: m.price, qty, needsContainer: m.needsContainer, box: m.needsContainer ? itemBox(m) : null });
    }
    const mealSubtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const containerCount = reusable ? lines.filter((l) => l.needsContainer).reduce((s, l) => s + l.qty, 0) : 0;
    const feePer = db.config.packagingFee;
    const depositPer = db.config.deposit;
    const packagingFee = containerCount * feePer;
    const acct = userId ? loyalty(userId) : null;
    const stamps = acct ? acct.stamps : 0;
    // how many of this order's containers will get the full refund on return
    let rewardsOnReturn = 0;
    if (acct) {
      let s = stamps;
      for (let i = 0; i < containerCount; i++) { if (s >= db.config.rewardAfter) { rewardsOnReturn++; s = 0; } else s++; }
    }
    const boxes = {};
    if (reusable) lines.forEach((l) => { if (l.needsContainer) boxes[l.box] = (boxes[l.box] || 0) + l.qty; });
    return { truck: t, lines, boxes, mealSubtotal, containerCount, feePer, depositPer, packagingFee, total: mealSubtotal + packagingFee, rewardsOnReturn, stamps };
  }

  function placeOrder({ userId = null, truckId, items, reusable = true, channel = 'web', method = 'card' }) {
    return tx(() => {
      if (userId && !user(userId)) fail('Unknown account');
      const q = quote({ userId, truckId, items, reusable });
      if (!q.lines.length) fail('Your cart is empty');
      if (!q.truck.active) fail(`${q.truck.name} is not taking orders right now`);
      // reserve clean containers — prefer the truck's own dispenser
      const clean = cleanAt(q.truck.dispenserId);
      const disp = machine(q.truck.dispenserId) || fail('This truck has no dispenser assigned');
      if (q.containerCount > 0 && disp.status !== 'ONLINE') fail('The container dispenser for this truck is under maintenance');
      // each dish gets the right kind of container (rectangular, bowl or mini), least-used first
      let pool = [];
      Object.entries(q.boxes).forEach(([kind, n]) => {
        const have = clean.filter((c) => boxKind(c) === kind).sort((a, b) => a.cycles - b.cycles);
        if (have.length < n) fail(`Only ${have.length} clean ${BOX_TYPES[kind].en.toLowerCase()}(s) are in the ${disp.short} dispenser right now`);
        pool = pool.concat(have.slice(0, n));
      });

      const o = {
        id: newId('O'),
        code: `ZAD-${++db.seq}`,
        token: rid(10),
        userId: userId || null,
        truckId: q.truck.id,
        lines: q.lines,
        mealSubtotal: q.mealSubtotal,
        containerCount: q.containerCount,
        feePer: q.feePer,
        depositPer: q.depositPer,
        packagingFee: q.packagingFee,
        total: q.total,
        paymentMethod: method,
        channel,
        status: 'PENDING',
        history: [{ status: 'PENDING', at: now() }],
        containerIds: pool.map((c) => c.id),
        returnedIds: [],
        lostIds: [],
        dispenserId: disp.id,
        dispensedAt: null,
        createdAt: now()
      };
      const pay = { id: newId('P'), orderId: o.id, userId: o.userId, amount: o.total, meals: o.mealSubtotal, packaging: o.packagingFee, method, status: 'SUCCEEDED', simulated: true, at: now() };
      o.paymentId = pay.id;
      pool.forEach((c) => { c.status = 'RESERVED'; c.orderId = o.id; c.location = `${disp.short} dispenser (reserved)`; });
      q.lines.forEach((l) => { const st = stockOf(disp.id, l.menuItemId); if (st) st.qty = Math.max(0, st.qty - l.qty); });
      db.orders.push(o);
      db.payments.push(pay);
      log('order', `${o.code} placed at ${q.truck.name} · ${money(o.total)} paid (simulated ${method})`, { orderId: o.id });
      if (o.userId) {
        const a = loyalty(o.userId); const max = db.config.rewardAfter;
        smsTo(o.userId, `Zad: order ${o.code} paid ${money(o.total)} at ${q.truck.name}. Stamps ${a.stamps}/${max} ${starsOf(a.stamps, max)}. Return the container for ${money(o.depositPer)} back.`,
          `زاد: تم دفع طلبك ${o.code} بقيمة ${money(o.total).replace('QAR', 'ر.ق')} من ${q.truck.name}. أختامك ${a.stamps}/${max} ${starsOf(a.stamps, max)}. رجّع العبوة ويرجع لك ${money(o.depositPer).replace('QAR', 'ر.ق')}.`, 'order');
      }
      return o;
    });
  }

  function parseOrderInput(input) {
    const raw = String(input || '').trim();
    if (!raw) return { code: '', token: null };
    const parts = raw.split('|');
    if (parts[0] === 'ZAD' && parts.length >= 3) return { code: parts[1].toUpperCase(), token: parts[2] };
    let code = raw.toUpperCase().replace(/\s+/g, '');
    if (/^\d+$/.test(code)) code = 'ZAD-' + code;
    if (/^ZAD\d+$/.test(code)) code = 'ZAD-' + code.slice(3);
    return { code, token: null };
  }

  function checkOrderForDispense(input) {
    const { code, token } = parseOrderInput(input);
    if (!code) return { ok: false, reason: 'Scan the order QR code or type the order number.' };
    const o = orderByCode(code);
    if (!o) return { ok: false, reason: `No order found with number ${code}.` };
    if (token && token !== o.token) return { ok: false, reason: 'This QR code is not valid (it may be a copy of an old code).', order: o };
    if (o.status === 'CANCELLED') return { ok: false, reason: `${o.code} was cancelled and refunded.`, order: o };
    const pay = find('payments', o.paymentId);
    if (!pay || pay.status !== 'SUCCEEDED') return { ok: false, reason: 'Payment for this order is not confirmed.', order: o };
    if (o.containerCount === 0) return { ok: false, reason: `${o.code} did not choose reusable packaging — nothing to dispense.`, order: o };
    if (o.dispensedAt) return { ok: false, reason: `This QR code was already used — containers for ${o.code} were dispensed ${timeAgo(o.dispensedAt)}.`, order: o };
    return { ok: true, order: o };
  }

  function dispense(input, machineId) {
    return tx(() => {
      const v = checkOrderForDispense(input);
      if (!v.ok) fail(v.reason);
      const o = order(v.order.id);
      const m = machine(machineId) || fail('Unknown dispenser');
      if (m.type !== 'dispenser') fail('This machine cannot dispense containers');
      if (m.status !== 'ONLINE') fail('This dispenser is under maintenance');
      if (o.dispenserId !== m.id) fail(`${o.code} is for a truck served by the ${machine(o.dispenserId).short} dispenser — please scan it there`);
      const t = truck(o.truckId);
      o.containerIds.forEach((cid) => {
        const c = container(cid);
        if (!c || c.status !== 'RESERVED' || c.orderId !== o.id) fail(`Container ${cid} is not reserved for this order`);
        c.status = 'DISPENSED';
        c.machineId = null;
        c.location = `${t.name} counter`;
      });
      o.dispensedAt = now();
      o.dispensedBy = m.id;
      log('dispense', `${m.short} dispensed ${o.containerIds.length} container(s) for ${o.code} → ${t.name}`, { orderId: o.id });
      return o;
    });
  }

  function setOrderStatus(orderId, next) {
    return tx(() => {
      const o = order(orderId) || fail('Order not found');
      applyStatus(o, next);
      return o;
    });
  }

  function applyStatus(o, next) {
    if (!(ORDER_FLOW[o.status] || []).includes(next)) fail(`Cannot move ${o.code} from ${o.status} to ${next}`);
    if (next === 'READY' && o.containerCount > 0 && !o.dispensedAt) fail(`Containers for ${o.code} have not been dispensed yet — scan the order at Machine 1 first`);
    if (next === 'CANCELLED') {
      const pay = find('payments', o.paymentId);
      db.refunds.push({ id: newId('R'), orderId: o.id, containerId: null, userId: o.userId, amount: o.total, kind: 'cancellation', machineId: null, at: now(), simulated: true });
      if (pay) pay.status = 'REFUNDED';
      o.containerIds.forEach((cid) => {
        const c = container(cid);
        if (!c) return;
        if (c.status === 'RESERVED') { c.status = 'CLEAN_AVAILABLE'; c.orderId = null; c.machineId = o.dispenserId; c.location = `${machine(o.dispenserId).short} dispenser`; }
        else if (c.status === 'DISPENSED') { c.status = 'RETURNED_DIRTY'; c.orderId = null; c.machineId = null; c.location = 'Central wash hub (unused, re-clean)'; }
      });
      log('order', `${o.code} cancelled · ${money(o.total)} refunded (simulated)`, { orderId: o.id });
    }
    if (next === 'COMPLETED') {
      o.containerIds.forEach((cid) => {
        const c = container(cid);
        if (c && c.status === 'DISPENSED') { c.status = 'IN_USE'; c.location = 'With customer'; }
      });
    }
    o.status = next;
    o.history.push({ status: next, at: now() });
    if (next !== 'CANCELLED') log('order', `${o.code} → ${next}`, { orderId: o.id });
  }

  /* ---------------- returns (Machine 2) ---------------- */
  function normaliseContainerId(input) {
    let s = String(input || '').trim().toUpperCase();
    if (s.startsWith('ZADC|')) s = s.slice(5);
    s = s.replace(/\s+/g, '');
    if (/^\d{3,5}$/.test(s)) s = 'ZC-' + s;
    if (/^ZC\d+$/.test(s)) s = 'ZC-' + s.slice(2);
    return s;
  }

  function verifyContainer(input) {
    const cid = normaliseContainerId(input);
    if (!cid) return { ok: false, reason: 'Scan the QR code on the container lid or type its ID.' };
    const c = container(cid);
    if (!c) return { ok: false, reason: `Container ${cid} is not registered with Zad.` };
    const base = { container: c };
    if (['RETURNED_DIRTY', 'WASHING', 'SANITISING', 'DRYING', 'INSPECTION'].includes(c.status)) return Object.assign(base, { ok: false, duplicate: true, reason: `${c.id} has already been returned — no second refund is possible.` });
    if (c.status === 'CLEAN_AVAILABLE') return Object.assign(base, { ok: false, duplicate: true, reason: `${c.id} is already clean and in storage. It has no active order.` });
    if (c.status === 'RESERVED') return Object.assign(base, { ok: false, reason: `${c.id} has not been dispensed yet.` });
    if (c.status === 'LOST') return Object.assign(base, { ok: false, reason: `${c.id} was reported lost and its deposit was closed. Please contact Zad support.` });
    if (c.status === 'DAMAGED' || c.status === 'OUT_OF_SERVICE') return Object.assign(base, { ok: false, reason: `${c.id} is out of service.` });
    const o = c.orderId ? order(c.orderId) : null;
    if (!o) return Object.assign(base, { ok: false, reason: `${c.id} has no active transaction.` });
    if (o.status === 'CANCELLED') return Object.assign(base, { ok: false, order: o, reason: `The order for ${c.id} was cancelled.` });
    if (c.status === 'DISPENSED' && o.status !== 'READY' && o.status !== 'COMPLETED') return Object.assign(base, { ok: false, order: o, reason: `${o.code} is still being prepared — the meal has not been collected yet.` });
    if (db.refunds.some((r) => r.containerId === c.id && r.orderId === o.id)) return Object.assign(base, { ok: false, duplicate: true, order: o, reason: 'A refund was already issued for this container on this order.' });
    const acct = o.userId ? loyalty(o.userId) : null;
    const isReward = !!(acct && acct.stamps >= db.config.rewardAfter);
    return Object.assign(base, { ok: true, order: o, user: o.userId ? user(o.userId) : null, stamps: acct ? acct.stamps : null, isReward, refund: isReward ? o.depositPer + (db.config.rewardBonus || 5) : o.depositPer });
  }

  function returnContainer(input, machineId) {
    return tx(() => {
      const m = machine(machineId) || fail('Unknown return station');
      if (m.type !== 'return') fail('This machine does not accept returns');
      if (m.status !== 'ONLINE') fail('This return station is under maintenance — please use another station');
      const v = verifyContainer(input);
      if (!v.ok) fail(v.reason);
      const c = container(v.container.id);
      const o = order(v.order.id);
      if (o.status === 'READY') applyStatus(o, 'COMPLETED');
      const acct = o.userId ? loyalty(o.userId) : null;
      let kind = 'deposit';
      let amount = o.depositPer;
      let stampsBefore = acct ? acct.stamps : null;
      if (acct) {
        if (acct.stamps >= db.config.rewardAfter) {
          kind = 'reward';
          amount = o.depositPer + (db.config.rewardBonus || 5);
          acct.stamps = 0;
          acct.rewardsRedeemed += 1;
          db.loyaltyTx.push({ id: newId('LT'), userId: acct.userId, kind: 'REDEEM', orderId: o.id, containerId: c.id, at: now() });
        } else {
          acct.stamps += 1;
          db.loyaltyTx.push({ id: newId('LT'), userId: acct.userId, kind: 'EARN', orderId: o.id, containerId: c.id, at: now() });
        }
        acct.lifetimeCycles += 1;
        acct.refundsTotal += amount;
      }
      const r = { id: newId('R'), orderId: o.id, containerId: c.id, userId: o.userId, amount, kind, machineId: m.id, at: now(), method: o.paymentMethod, simulated: true };
      db.refunds.push(r);
      c.status = 'RETURNED_DIRTY';
      c.cycles += 1;
      c.orderId = null;
      c.lastOrderId = o.id;
      c.machineId = m.id;
      c.location = `${m.short} (dirty compartment)`;
      c.returnedAt = now();
      o.returnedIds.push(c.id);
      log('return', `${c.id} returned at ${m.short} · ${money(amount)} refunded${kind === 'reward' ? ' (deposit + QAR 5 off the 6th meal)' : ''}${o.userId ? '' : ' · guest'}`, { orderId: o.id });
      if (acct) {
        const max = db.config.rewardAfter; const ar$ = money(amount).replace('QAR', 'ر.ق');
        const cash = o.paymentMethod === 'cash'; const to = cash ? 'in cash' : 'to your card'; const toAr = cash ? 'كاش' : 'على بطاقتك';
        if (kind === 'reward') smsTo(o.userId, `Zad: 🎁 your 6th meal is QAR 5 off — ${money(amount)} back ${to} (QAR 5 deposit + QAR 5 off). Your stamp card starts again.`, `زاد: 🎁 وجبتك السادسة عليها خصم ٥ ريال — رجع لك ${ar$} ${toAr} (٥ ريال التأمين + ٥ ريال خصم). وبطاقة الأختام بدأت من جديد.`, 'reward');
        else smsTo(o.userId, `Zad: thanks for returning your container 🌿 ${money(amount)} back ${to}. Stamps ${acct.stamps}/${max} ${starsOf(acct.stamps, max)}${acct.stamps >= max ? ' — your 6th meal is QAR 5 off!' : ''}`, `زاد: شكرًا لإرجاع العبوة 🌿 رجع لك ${ar$} ${toAr}. أختامك ${acct.stamps}/${max} ${starsOf(acct.stamps, max)}${acct.stamps >= max ? ' — وجبتك السادسة عليها خصم ٥ ريال!' : ''}`, 'stamp');
      }
      return { refund: clone(r), isReward: kind === 'reward', stampsBefore, account: acct ? clone(acct) : null, orderCode: o.code, containerId: c.id };
    });
  }

  /* ---------------- cleaning ---------------- */
  function redistributionTarget() {
    // clean containers go back to a dispenser that actually serves food trucks
    let disp = db.machines.filter((m) => m.type === 'dispenser' && m.status === 'ONLINE');
    const serving = disp.filter((m) => db.trucks.some((t) => t.active && t.dispenserId === m.id));
    if (serving.length) disp = serving;
    if (!disp.length) return null;
    return disp.map((m) => ({ m, n: cleanAt(m.id).length / m.capacity })).sort((a, b) => a.n - b.n)[0].m;
  }

  function advanceCleaningRaw(c, stepKey) {
    const step = CLEANING_STEPS.find((s) => s.key === stepKey);
    if (!step) fail('Unknown cleaning stage');
    if (!step.to) { // washing / rinsing happen while status is WASHING
      if (c.status !== 'WASHING') fail(`${c.id} must be in WASHING for this stage`);
      db.cleaningLogs.push({ id: newId('CL'), containerId: c.id, stage: step.key, reading: step.reading, passed: true, at: now() });
      return c;
    }
    const idx = CLEAN_FLOW.indexOf(c.status);
    if (idx < 0 || CLEAN_FLOW[idx + 1] !== step.to) fail(`${c.id} cannot go from ${c.status} to ${step.to}`);
    if (step.to === 'CLEAN_AVAILABLE') {
      if (c.cycles >= db.config.maxCycles) {
        c.status = 'DAMAGED';
        c.location = 'Retired at inspection (end of life)';
        db.cleaningLogs.push({ id: newId('CL'), containerId: c.id, stage: 'INSPECT', reading: 'Failed: end of service life', passed: false, at: now() });
        log('cleaning', `${c.id} failed inspection and was retired`);
        return c;
      }
      const target = redistributionTarget();
      c.status = 'CLEAN_AVAILABLE';
      c.machineId = target ? target.id : null;
      c.location = target ? `${target.short} dispenser` : 'Central clean storage';
      c.lastCleaned = now();
    } else {
      c.status = step.to;
      c.location = 'Cleaning unit';
    }
    db.cleaningLogs.push({ id: newId('CL'), containerId: c.id, stage: step.key, reading: step.reading, passed: true, at: now() });
    if (db.cleaningLogs.length > 1500) db.cleaningLogs.splice(0, db.cleaningLogs.length - 1500);
    return c;
  }

  function cleaningStep(containerId, stepKey) {
    return tx(() => {
      const c = container(containerId) || fail('Container not found');
      advanceCleaningRaw(c, stepKey);
      if (stepKey === 'READY') log('cleaning', `${c.id} cleaned, inspected and moved to ${c.location}`);
      return clone(c);
    });
  }

  function cleanFullyRaw(c) {
    const startIdx = { RETURNED_DIRTY: 0, WASHING: 1, SANITISING: 4, DRYING: 5, INSPECTION: 6 }[c.status];
    if (startIdx == null) return false;
    for (let i = startIdx; i < CLEANING_STEPS.length; i++) {
      advanceCleaningRaw(c, CLEANING_STEPS[i].key);
      if (c.status === 'DAMAGED') break;
    }
    return true;
  }

  function cleanAllDirty() {
    return tx(() => {
      const list = db.containers.filter((c) => CLEAN_FLOW.slice(0, 5).includes(c.status));
      list.forEach((c) => cleanFullyRaw(c));
      if (list.length) log('cleaning', `Cleaning batch: ${list.length} container(s) washed, sanitised, inspected and redistributed`);
      return list.length;
    });
  }

  /* ---------------- admin: containers, machines, trucks, config ---------------- */
  function setContainerStatus(containerId, status) {
    return tx(() => {
      const c = container(containerId) || fail('Container not found');
      const o = c.orderId ? order(c.orderId) : null;
      if (status === 'LOST') {
        if (!['IN_USE', 'DISPENSED'].includes(c.status)) fail('Only containers that are out with customers can be marked lost');
        if (o) {
          o.lostIds.push(c.id);
          db.forfeits.push({ id: newId('F'), orderId: o.id, containerId: c.id, amount: o.depositPer, feePer: o.feePer, at: now() });
          if (o.status === 'READY') applyStatus(o, 'COMPLETED');
        }
        c.status = 'LOST'; c.orderId = null; c.machineId = null; c.location = 'Unknown';
        log('container', `${c.id} marked LOST · ${o ? money(o.depositPer) + ' deposit forfeited' : ''}`);
      } else if (status === 'DAMAGED' || status === 'OUT_OF_SERVICE') {
        if (['RESERVED', 'DISPENSED', 'IN_USE'].includes(c.status)) fail('Wait until the container is returned before taking it out of service');
        c.status = status; c.machineId = null; c.location = status === 'DAMAGED' ? 'Repair / recycling' : 'Storage (out of service)';
        log('container', `${c.id} marked ${status}`);
      } else if (status === 'RETURNED_DIRTY') {
        if (!['DAMAGED', 'OUT_OF_SERVICE', 'LOST'].includes(c.status)) fail('Only damaged, lost or out-of-service containers can be restored');
        c.status = 'RETURNED_DIRTY'; c.machineId = null; c.location = 'Central wash hub';
        log('container', `${c.id} restored — must be cleaned and inspected before use`);
      } else fail('Unsupported status change');
    });
  }

  function registerContainers(n, type) {
    n = Math.floor(Number(n));
    if (!(n >= 1 && n <= 200)) fail('Register between 1 and 200 containers at a time');
    return tx(() => {
      const ids = [];
      for (let i = 0; i < n; i++) {
        const id = `ZC-${++db.containerSeq}`;
        const kind = BOX_TYPES[type] ? type : /round|bowl/i.test(type || '') ? 'bowl' : /mini/i.test(type || '') ? 'mini' : 'rect';
        db.containers.push({ id, kind, type: BOX_TYPES[kind].label, status: 'RETURNED_DIRTY', cycles: 0, machineId: null, location: 'Central wash hub (new — first clean)', orderId: null, lastCleaned: null, registeredAt: now() });
        ids.push(id);
      }
      log('container', `Registered ${n} new container(s): ${ids[0]}${n > 1 ? '…' + ids[ids.length - 1] : ''} (cleaning required before first use)`);
      return ids;
    });
  }

  function toggleMachine(id) {
    return tx(() => {
      const m = machine(id) || fail('Machine not found');
      m.status = m.status === 'ONLINE' ? 'MAINTENANCE' : 'ONLINE';
      m.alert = m.status === 'MAINTENANCE' ? 'Scheduled maintenance' : null;
      log('machine', `${m.short} set to ${m.status}`);
    });
  }

  function updateConfig(patch) {
    return tx(() => {
      const c = Object.assign({}, db.config);
      ['packagingFee', 'deposit', 'rewardAfter', 'adRevenueMonthly'].forEach((k) => { if (patch[k] !== undefined && patch[k] !== '') c[k] = Number(patch[k]); });
      if (!(c.packagingFee > 0)) fail('Packaging payment must be more than 0');
      if (!(c.deposit >= 0 && c.deposit <= c.packagingFee)) fail('The refundable deposit must be between 0 and the packaging payment');
      if (!(Number.isInteger(c.rewardAfter) && c.rewardAfter >= 1 && c.rewardAfter <= 20)) fail('Reward cycle must be a whole number from 1 to 20');
      db.config = c;
      log('config', `Settings updated: packaging QAR ${c.packagingFee}, deposit QAR ${c.deposit}, reward after ${c.rewardAfter} cycles`);
    });
  }

  function addTruck({ name, emoji, cuisine, area, dispenserId, plan }) {
    name = String(name || '').trim();
    if (name.length < 2) fail('Enter the food truck name');
    if (!machine(dispenserId)) fail('Choose a dispenser');
    if (!PLANS[plan]) fail('Choose a subscription plan');
    return tx(() => {
      const t = { id: newId('T'), name, emoji: emoji || '🚚', cuisine: cuisine || 'Street food', area: area || machine(dispenserId).area, dispenserId, active: true, color: '#E4ECDB', joinedAt: now() };
      db.trucks.push(t);
      db.subscriptions.push({ id: newId('S'), truckId: t.id, plan, status: 'ACTIVE', startedAt: now() });
      log('truck', `${t.name} joined Zad on the ${plan} plan`);
      return t;
    });
  }

  function addMenuItem({ truckId, name, price, emoji, category, needsContainer }) {
    if (!truck(truckId)) fail('Choose a food truck');
    name = String(name || '').trim();
    price = Number(price);
    if (name.length < 2) fail('Enter the meal name');
    if (!(price > 0)) fail('Enter a price');
    return tx(() => {
      const m = { id: newId('M'), truckId, name, price, emoji: emoji || '🍽️', category: category || 'Mains', desc: '', needsContainer: needsContainer !== false && needsContainer !== 'false', available: true };
      db.menu.push(m);
      log('menu', `Menu item added to ${truck(truckId).name}: ${name} (${money(price)})`);
      return m;
    });
  }

  function toggleMenuItem(id) {
    return tx(() => {
      const m = find('menu', id) || fail('Menu item not found');
      m.available = !m.available;
      log('menu', `${m.name} marked ${m.available ? 'available' : 'sold out'}`);
    });
  }

  function setPlan(truckId, plan) {
    if (!PLANS[plan]) fail('Unknown plan');
    return tx(() => {
      const s = db.subscriptions.find((x) => x.truckId === truckId) || fail('No subscription');
      s.plan = plan;
      log('subscription', `${truck(truckId).name} moved to the ${plan} plan`);
    });
  }

  function requestContainers(truckId, n) {
    n = Math.floor(Number(n));
    if (!(n >= 1 && n <= 200)) fail('Request between 1 and 200 containers');
    return tx(() => {
      const t = truck(truckId) || fail('Unknown truck');
      const r = { id: newId('RQ'), truckId, dispenserId: t.dispenserId, n, status: 'OPEN', at: now() };
      db.requests.push(r);
      log('request', `${t.name} requested ${n} clean containers for ${machine(t.dispenserId).short}`);
      return r;
    });
  }

  function fulfilRequest(reqId) {
    return tx(() => {
      const r = find('requests', reqId) || fail('Request not found');
      if (r.status !== 'OPEN') fail('Request already handled');
      const target = machine(r.dispenserId);
      const donors = db.containers.filter((c) => c.status === 'CLEAN_AVAILABLE' && c.machineId !== target.id);
      const moving = donors.slice(0, r.n);
      moving.forEach((c) => { c.machineId = target.id; c.location = `${target.short} dispenser`; });
      r.status = 'FULFILLED';
      r.moved = moving.length;
      r.doneAt = now();
      log('request', `Restock: moved ${moving.length}/${r.n} clean containers to ${target.short}`);
      return moving.length;
    });
  }

  function reset() {
    db = buildSeed();
    persist();
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: null }));
    listeners.forEach((fn) => fn('local'));
  }

  /* ---------------- analytics ---------------- */
  function stats(range) {
    const c = db.containers;
    const by = {};
    LIFECYCLE.concat(EXTRA_STATUSES).forEach((s) => { by[s] = 0; });
    c.forEach((x) => { by[x.status] = (by[x.status] || 0) + 1; });
    const since = range === 'month' ? startOfMonth() : range === 'today' ? startOfDay() : 0;
    const orders = db.orders.filter((o) => o.status !== 'CANCELLED' && o.createdAt >= since);
    const returns = db.refunds.filter((r) => (r.kind === 'deposit' || r.kind === 'reward') && r.at >= since);
    const rewards = returns.filter((r) => r.kind === 'reward');
    const forfeits = db.forfeits.filter((f) => f.at >= since);
    const orderFee = (id) => { const o = order(id); return o ? o.feePer : db.config.packagingFee; };
    const orderDep = (id) => { const o = order(id); return o ? o.depositPer : db.config.deposit; };
    const grossService = returns.reduce((s, r) => s + orderFee(r.orderId) - orderDep(r.orderId), 0) + forfeits.reduce((s, f) => s + (f.feePer - f.amount), 0);
    const rewardCost = rewards.reduce((s, r) => s + r.amount - orderDep(r.orderId), 0);
    const forfeited = forfeits.reduce((s, f) => s + f.amount, 0);
    let liability = 0; let outstanding = 0;
    db.orders.forEach((o) => {
      if (o.status === 'CANCELLED') return;
      const open = o.containerIds.filter((id) => !o.returnedIds.includes(id) && !o.lostIds.includes(id)).length;
      liability += open * o.depositPer;
      if (o.dispensedAt) outstanding += open;
    });
    const subs = db.subscriptions.filter((s) => s.status === 'ACTIVE');
    const subscriptionRevenue = subs.reduce((s, x) => s + PLANS[x.plan].price, 0);
    const concluded = returns.length + forfeits.length;
    const returnRate = concluded ? returns.length / concluded : null;
    const refundsIssued = returns.reduce((s, r) => s + r.amount, 0);
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d0 = startOfDay() - i * 864e5; const d1 = d0 + 864e5;
      days.push({ day: d0, orders: db.orders.filter((o) => o.status !== 'CANCELLED' && o.createdAt >= d0 && o.createdAt < d1).length, returns: db.refunds.filter((r) => r.kind !== 'cancellation' && r.at >= d0 && r.at < d1).length });
    }
    return {
      byStatus: by,
      totalContainers: c.length,
      cleaning: by.RETURNED_DIRTY + by.WASHING + by.SANITISING + by.DRYING + by.INSPECTION,
      inUse: by.DISPENSED + by.IN_USE,
      customers: db.users.filter((u) => u.role === 'customer').length,
      guestOrders: orders.filter((o) => !o.userId).length,
      orders: orders.length,
      reusableOrders: orders.filter((o) => o.containerCount > 0).length,
      adoption: orders.length ? orders.filter((o) => o.containerCount > 0).length / orders.length : null,
      returns: returns.length,
      rewards: rewards.length,
      returnRate,
      outstanding,
      packagingCharged: orders.reduce((s, o) => s + o.packagingFee, 0),
      refundsIssued,
      grossService,
      rewardCost,
      netService: grossService - rewardCost,
      forfeited,
      liability,
      subscriptionRevenue,
      mealSales: orders.reduce((s, o) => s + o.mealSubtotal, 0),
      duplicateRefunds: duplicateRefundCount(),
      singleUseAvoided: returns.length,
      gramsAvoided: returns.length * db.config.gramsPerSingleUse,
      days
    };
  }

  function duplicateRefundCount() {
    const seen = new Set(); let dup = 0;
    db.refunds.forEach((r) => { if (!r.containerId) return; const k = r.orderId + '|' + r.containerId; if (seen.has(k)) dup++; seen.add(k); });
    return dup;
  }

  function truckStats(truckId) {
    const t = truck(truckId);
    const month = startOfMonth(); const today = startOfDay();
    const orders = db.orders.filter((o) => o.truckId === truckId);
    const live = orders.filter((o) => o.status !== 'CANCELLED');
    const usedThisMonth = live.filter((o) => o.dispensedAt && o.dispensedAt >= month).reduce((s, o) => s + o.containerCount, 0);
    const sub = db.subscriptions.find((s) => s.truckId === truckId);
    const plan = sub ? PLANS[sub.plan] : null;
    const returnedIds = new Set(db.refunds.filter((r) => r.kind !== 'cancellation').map((r) => r.containerId + '|' + r.orderId));
    const reuses = live.reduce((s, o) => s + o.containerIds.filter((id) => returnedIds.has(id + '|' + o.id)).length, 0);
    const monthContainers = live.filter((o) => o.createdAt >= month).reduce((s, o) => s + o.containerCount, 0);
    return {
      truck: t,
      sub, plan,
      usedThisMonth,
      todayOrders: live.filter((o) => o.createdAt >= today).length,
      todaySales: live.filter((o) => o.createdAt >= today).reduce((s, o) => s + o.mealSubtotal, 0),
      monthOrders: live.filter((o) => o.createdAt >= month).length,
      monthSales: live.filter((o) => o.createdAt >= month).reduce((s, o) => s + o.mealSubtotal, 0),
      monthContainers,
      reuses,
      clean: cleanAt(t.dispenserId).length,
      singleUseCostMonth: monthContainers * db.config.singleUseCost
    };
  }

  function startOfDay(t) { const d = new Date(t || now()); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function startOfMonth(t) { const d = new Date(t || now()); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function money(n) { n = Number(n) || 0; return 'QAR ' + (Number.isInteger(n) ? n : n.toFixed(2)); }
  function timeAgo(t) {
    const s = Math.round((Date.now() - t) / 1000);
    if (s < 45) return 'just now';
    if (s < 3600) return `${Math.round(s / 60)} min ago`;
    if (s < 86400) return `${Math.round(s / 3600)} h ago`;
    return `${Math.round(s / 86400)} d ago`;
  }

  /* ---------------- demo seed data ---------------- */
  function buildSeed() {
    silent = true;
    const realNow = Date.now();
    db = {
      version: VERSION, seededAt: realNow, updatedAt: realNow, seq: 1000, containerSeq: 1000,
      config: Object.assign({}, DEFAULT_CONFIG),
      users: [], trucks: [], menu: [], ads: [], stock: {}, machines: [], containers: [], orders: [], payments: [], refunds: [], forfeits: [],
      loyalty: {}, loyaltyTx: [], cleaningLogs: [], subscriptions: [], requests: [], activity: [], sms: []
    };

    db.users.push(
      { id: 'U-SARA', role: 'customer', name: 'Sara (demo)', email: 'sara@demo.zad', phone: '55501234', cardOnFile: 'Visa •• 4821', createdAt: realNow - 30 * 864e5, prefs: { returnReminders: true, rewards: true, offers: false } },
      { id: 'U-AHMED', role: 'customer', name: 'Ahmed (demo)', email: 'ahmed@demo.zad', phone: '55505678', cardOnFile: 'Mastercard •• 1907', createdAt: realNow - 40 * 864e5, prefs: { returnReminders: true, rewards: true, offers: true } },
      { id: 'U-ADMIN', role: 'admin', name: 'Zad Operations', email: 'ops@demo.zad', createdAt: realNow - 60 * 864e5, prefs: {} }
    );
    loyalty('U-SARA'); loyalty('U-AHMED');

    const M = (id, type, short, name, area, x, y, capacity, extra) => Object.assign({ id, type, short, name, area, x, y, capacity, status: 'ONLINE', alert: null }, extra || {});
    db.machines.push(
      M('M1-KAT', 'dispenser', 'Katara M1', 'Katara Cultural Village — Dispenser', 'Katara', 418, 118, 60),
      M('M2-KAT', 'return', 'Katara M2', 'Katara Cultural Village — Return station', 'Katara', 442, 138, 40),
      M('M1-QU', 'dispenser', 'QU M1', 'Qatar University — Dispenser', 'Qatar University', 352, 58, 60),
      M('M2-QU', 'return', 'QU M2', 'Qatar University — Return station', 'Qatar University', 378, 76, 40),
      M('M2-WB', 'return', 'West Bay M2', 'West Bay Corniche — Return station', 'West Bay', 470, 214, 40),
      M('M2-EDU', 'return', 'Education City M2', 'Education City — Return station', 'Education City', 196, 196, 40),
      M('M2-ASP', 'return', 'Aspire M2', 'Aspire Park — Return station', 'Aspire Park', 236, 290, 40, { status: 'MAINTENANCE', alert: 'Drying unit temperature check' })
    );

    const T = (id, name, emoji, cuisine, area, dispenserId, color, plan) => {
      db.trucks.push({ id, name, emoji, cuisine, area, dispenserId, active: true, color, joinedAt: realNow - 45 * 864e5 });
      db.subscriptions.push({ id: 'S-' + id.slice(2), truckId: id, plan, status: 'ACTIVE', startedAt: realNow - 45 * 864e5 });
    };
    T('T-DUNE', 'Dune Burgers', '🍔', 'Smash burgers & fries', 'Katara', 'M1-KAT', '#F6E7CF', 'Standard');
    T('T-PIZZA', 'Napoli Oven', '🍕', 'Wood-fired pizza', 'Katara', 'M1-KAT', '#FBE3D6', 'Standard');
    T('T-PASTA', 'Bahar Pasta', '🍝', 'Fresh pasta bowls', 'Katara', 'M1-KAT', '#F7E3CF', 'Basic');
    T('T-LAFFA', 'Laffa Lane', '🌯', 'Shawarma & wraps', 'Katara', 'M1-KAT', '#E9EFD9', 'Standard');
    T('T-RICE', 'Machboos House', '🍛', 'Machboos, biryani & rice plates', 'Katara', 'M1-KAT', '#F5E8C8', 'Standard');
    T('T-GRILL', 'Corniche Grill', '🍢', 'Grills, sandwiches & salads', 'Katara', 'M1-KAT', '#E3ECE6', 'Premium');
    T('T-SEA', 'Pearl Catch', '🐟', 'Fish, shrimp & seafood', 'Katara', 'M1-KAT', '#DDEBF0', 'Standard');
    T('T-GREEN', 'Green Bowl', '🥗', 'Salads & healthy bowls', 'Katara', 'M1-KAT', '#E2F0D8', 'Basic');
    T('T-BREAK', 'Sabah Breakfast', '🍳', 'All-day breakfast', 'Katara', 'M1-KAT', '#FFF1CC', 'Basic');
    T('T-SWEET', 'Sweet Dallah', '🍰', 'Cakes, tiramisu & Arabic sweets', 'Katara', 'M1-KAT', '#F4E1DC', 'Basic');
    T('T-FRUIT', 'Fruit Souq', '🍉', 'Fresh fruit cups & juices', 'Katara', 'M1-KAT', '#FDE2E4', 'Basic');
    T('T-KARAK', 'Karak Corner', '☕', 'Karak, coffee & cold drinks', 'Katara', 'M1-KAT', '#EFE3D3', 'Basic');

    const I = (truckId, name, price, emoji, category, desc, needsContainer = true) => db.menu.push({ id: newId('M'), truckId, name, price, emoji, category, desc, needsContainer, box: needsContainer ? (BOX_BY_CATEGORY[category] || 'rect') : null, available: true });
    I('T-DUNE', 'Classic Smash Burger', 25, '🍔', 'Burgers', 'Double smashed beef, cheddar, pickles, house sauce');
    I('T-DUNE', 'Crispy Chicken Burger', 23, '🍔', 'Burgers', 'Buttermilk chicken, slaw, chipotle mayo');
    I('T-DUNE', 'Halloumi Burger', 24, '🧀', 'Burgers', 'Grilled halloumi, roasted peppers, rocket');
    I('T-DUNE', 'Za’atar Fries', 12, '🍟', 'Burgers', 'Skin-on fries with za’atar salt');
    I('T-PIZZA', 'Margherita', 28, '🍕', 'Pizza', 'Tomato, mozzarella, basil');
    I('T-PIZZA', 'Chicken Tikka Pizza', 34, '🍕', 'Pizza', 'Spiced chicken, onion, coriander');
    I('T-PIZZA', 'Veggie Supreme', 30, '🫑', 'Pizza', 'Peppers, olives, mushroom, onion');
    I('T-PIZZA', 'Zaatar Manakish', 12, '🫓', 'Pizza', 'Thyme, sesame and olive oil');
    I('T-PASTA', 'Penne Arrabbiata', 24, '🍝', 'Pasta', 'Spicy tomato, garlic, basil');
    I('T-PASTA', 'Spiced Chicken Pasta', 29, '🍝', 'Pasta', 'Machboos-spiced chicken, creamy sauce');
    I('T-PASTA', 'Mac & Cheese', 20, '🧀', 'Pasta', 'Three-cheese baked macaroni');
    I('T-PASTA', 'Pesto Penne', 26, '🌿', 'Pasta', 'Basil pesto, parmesan, pine nuts');
    I('T-LAFFA', 'Chicken Shawarma Wrap', 18, '🌯', 'Shawarma', 'Garlic toum, pickles, fries inside');
    I('T-LAFFA', 'Beef Shawarma Plate', 28, '🥙', 'Shawarma', 'Rice, salad, tahini, bread');
    I('T-LAFFA', 'Falafel Wrap', 15, '🧆', 'Shawarma', 'Herb falafel, tahini, turnip pickles');
    I('T-LAFFA', 'Hummus & Bread', 12, '🫓', 'Shawarma', 'Creamy hummus, olive oil, warm bread');
    I('T-RICE', 'Chicken Machboos', 30, '🍛', 'Rice', 'Spiced rice, slow-cooked chicken, daqoos');
    I('T-RICE', 'Lamb Biryani', 36, '🍛', 'Rice', 'Basmati, tender lamb, raita');
    I('T-RICE', 'Fish Machboos', 34, '🐟', 'Rice', 'Hamour, loomi rice, onions');
    I('T-RICE', 'Harees', 22, '🥣', 'Rice', 'Slow-cooked wheat and chicken');
    I('T-GRILL', 'Mixed Grill Plate', 38, '🍢', 'Grills', 'Shish tawook, kofta, grilled vegetables');
    I('T-GRILL', 'Shish Tawook', 26, '🍢', 'Grills', 'Garlic chicken skewers, fries');
    I('T-GRILL', 'Club Sandwich', 22, '🥪', 'Grills', 'Chicken, turkey, egg, lettuce, tomato');
    I('T-GRILL', 'Halloumi Sandwich', 19, '🥪', 'Grills', 'Grilled halloumi, tomato, mint');
    I('T-SEA', 'Fish & Chips', 32, '🐟', 'Seafood', 'Crispy hamour, fries, tartare');
    I('T-SEA', 'Shrimp Rice Bowl', 35, '🍤', 'Seafood', 'Spiced shrimp, saffron rice');
    I('T-SEA', 'Calamari', 26, '🦑', 'Seafood', 'Fried squid rings, lemon aioli');
    I('T-SEA', 'Grilled Salmon Bowl', 42, '🐟', 'Seafood', 'Salmon, greens, quinoa, citrus');
    I('T-GREEN', 'Grilled Chicken Salad', 25, '🥗', 'Salads', 'Greens, quinoa, lemon dressing');
    I('T-GREEN', 'Fattoush', 18, '🥗', 'Salads', 'Crispy bread, sumac, pomegranate');
    I('T-GREEN', 'Caesar Salad', 22, '🥬', 'Salads', 'Romaine, parmesan, croutons');
    I('T-GREEN', 'Acai Bowl', 27, '🫐', 'Salads', 'Acai, banana, granola, berries');
    I('T-BREAK', 'Shakshuka', 20, '🍳', 'Breakfast', 'Eggs in spiced tomato, bread');
    I('T-BREAK', 'Balaleet', 18, '🍳', 'Breakfast', 'Sweet saffron vermicelli, omelette');
    I('T-BREAK', 'Pancake Stack', 22, '🥞', 'Breakfast', 'Maple, berries, cream');
    I('T-BREAK', 'Foul Medames', 15, '🫘', 'Breakfast', 'Fava beans, cumin, olive oil');
    I('T-SWEET', 'Chocolate Fudge Cake', 16, '🍰', 'Sweets', 'Rich layered chocolate cake');
    I('T-SWEET', 'Tiramisu', 18, '🍮', 'Sweets', 'Classic mascarpone and coffee');
    I('T-SWEET', 'Luqaimat', 12, '🍯', 'Sweets', 'Crispy dumplings with date syrup');
    I('T-SWEET', 'Kunafa', 20, '🥮', 'Sweets', 'Warm cheese kunafa, pistachio');
    I('T-FRUIT', 'Mixed Fruit Cup', 15, '🍉', 'Fruit', 'Watermelon, mango, berries, kiwi');
    I('T-FRUIT', 'Mango Sticky Bowl', 18, '🥭', 'Fruit', 'Fresh mango, coconut, chia');
    I('T-FRUIT', 'Fresh Orange Juice', 12, '🍊', 'Fruit', 'Served in a returnable cup at the truck', false);
    I('T-FRUIT', 'Avocado Shake', 16, '🥑', 'Fruit', 'Avocado, honey, milk — returnable cup', false);
    I('T-KARAK', 'Karak Tea', 5, '☕', 'Drinks', 'Served in a returnable cup', false);
    I('T-KARAK', 'Spanish Latte', 16, '☕', 'Drinks', 'Served in a returnable cup', false);
    I('T-KARAK', 'Fresh Lemon Mint', 10, '🍋', 'Drinks', 'Served in a returnable cup', false);
    I('T-KARAK', 'Water', 2, '💧', 'Drinks', 'Refill at the station', false);

    db.ads.push(
      { id: 'AD-1', business: 'Karak Corner', businessAr: 'ركن الكرك', message: 'Two cups of karak for QAR 3 — 20 m away', messageAr: 'كوبين كرك بـ ٣ ريال — على بعد ٢٠ متر', icon: '☕', bg: '#7A3E1D,#C0642B', plan: 'month', price: 500, startsAt: realNow - 5 * 864e5, endsAt: realNow + 25 * 864e5, paid: true, simulated: true },
      { id: 'AD-2', business: 'Corniche Bikes', businessAr: 'دراجات الكورنيش', message: 'Rent a bike by the hour — first 15 min free', messageAr: 'استأجر دراجة بالساعة — أول ١٥ دقيقة مجانًا', icon: '🚲', bg: '#1F4E6B,#3C8DBC', plan: 'week', price: 150, startsAt: realNow - 2 * 864e5, endsAt: realNow + 5 * 864e5, paid: true, simulated: true },
      { id: 'AD-3', business: 'Sweet Dallah', businessAr: 'سويت دلّة', message: 'New kunafa tiramisu — order it on the screen', messageAr: 'تيراميسو كنافة جديد — اطلبه من الشاشة', icon: '🍰', bg: '#5B2A5E,#A0508F', plan: 'month', price: 500, startsAt: realNow - 10 * 864e5, endsAt: realNow + 20 * 864e5, paid: true, simulated: true }
    );

    const kinds = ['rect', 'rect', 'bowl', 'rect', 'mini', 'bowl', 'rect', 'mini'];
    for (let i = 0; i < 100; i++) {
      const id = `ZC-${++db.containerSeq}`;
      const machineId = i < 88 ? 'M1-KAT' : 'M1-QU';
      const kind = kinds[i % kinds.length];
      db.containers.push({ id, kind, type: BOX_TYPES[kind].label, status: 'CLEAN_AVAILABLE', cycles: 5 + Math.floor(Math.random() * 55), machineId, location: `${machine(machineId).short} dispenser`, orderId: null, lastCleaned: realNow - Math.floor(Math.random() * 3) * 864e5, registeredAt: realNow - 50 * 864e5 });
    }

    // Replay ~2 weeks of history through the real business rules so every number is consistent
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const returnStations = ['M2-KAT', 'M2-QU', 'M2-WB', 'M2-EDU'];
    const customers = [];
    for (let i = 0; i < 5; i++) customers.push('U-AHMED');
    for (let i = 0; i < 2; i++) customers.push('U-SARA');
    for (let i = 0; i < 26; i++) customers.push(null);
    customers.sort(() => Math.random() - 0.5);
    const methods = ['card', 'apple_pay', 'card', 'google_pay'];

    const runCycle = (userId, at, opts) => {
      opts = opts || {};
      clockOverride = at;
      const inStock = (m) => { const st = stockOf(truck(m.truckId).dispenserId, m.id); return !st || st.qty > 2; };
      const t = opts.truckId ? truck(opts.truckId) : pick(db.trucks.filter((x) => db.menu.some((m) => m.truckId === x.id && m.needsContainer && inStock(m))));
      const mains = db.menu.filter((m) => m.truckId === t.id && m.needsContainer && inStock(m));
      const drinks = db.menu.filter((m) => m.truckId === t.id && !m.needsContainer);
      const items = [{ menuItemId: pick(mains).id, qty: 1 }];
      if (drinks.length && Math.random() < 0.3) items.push({ menuItemId: drinks[0].id, qty: 1 });
      const o = placeOrder({ userId, truckId: t.id, items, reusable: true, channel: Math.random() < 0.4 ? 'kiosk' : 'web', method: pick(methods) });
      if (opts.cancel) { clockOverride += 3 * 6e4; setOrderStatus(o.id, 'CANCELLED'); return o; }
      clockOverride += 2 * 6e4; dispense(o.code, t.dispenserId);
      clockOverride += 1 * 6e4; setOrderStatus(o.id, 'ACCEPTED');
      clockOverride += 1 * 6e4; setOrderStatus(o.id, 'PREPARING');
      clockOverride += 7 * 6e4; setOrderStatus(o.id, 'READY');
      clockOverride += 3 * 6e4; setOrderStatus(o.id, 'COMPLETED');
      if (opts.keep) return o;
      clockOverride += opts.quiet ? 4 * 6e4 : (40 + Math.floor(Math.random() * 120)) * 6e4;
      o.containerIds.forEach((cid) => returnContainer(cid, pick(returnStations)));
      if (opts.lost) return o;
      if (!opts.dirty) {
        clockOverride += opts.quiet ? 6 * 6e4 : 90 * 6e4;
        o.containerIds.forEach((cid) => { const c = container(cid); if (c) cleanFullyRaw(c); });
      }
      return o;
    };

    customers.forEach((u, i) => {
      const dayBack = 13 - Math.floor((i * 13) / customers.length);
      const at = startOfDay(realNow) - dayBack * 864e5 + (11 + Math.floor(Math.random() * 9)) * 36e5;
      runCycle(u, at);
    });
    // a cancelled order, a lost container, two containers waiting for cleaning, three still with customers
    runCycle(null, startOfDay(realNow) - 9 * 864e5 + 13 * 36e5, { cancel: true });
    const lostOrder = runCycle(null, startOfDay(realNow) - 8 * 864e5 + 19 * 36e5, { keep: true });
    clockOverride = startOfDay(realNow) - 2 * 864e5;
    setContainerStatus(lostOrder.containerIds[0], 'LOST');
    runCycle(null, realNow - 5 * 36e5, { dirty: true });
    runCycle(null, realNow - 4 * 36e5, { dirty: true });
    runCycle(null, realNow - 3 * 36e5, { keep: true });
    runCycle(null, realNow - 2 * 36e5, { keep: true });
    runCycle(null, realNow - 70 * 6e4, { keep: true });

    clockOverride = null;
    // fresh food each partner loaded into the machine this morning
    db.menu.forEach((m, i) => {
      const t = truck(m.truckId);
      if (!t || !t.dispenserId) return;
      const cap = m.needsContainer ? 12 : 20;
      const qty = i % 11 === 3 ? 0 : i % 7 === 2 ? 2 : Math.max(3, cap - (i * 5) % 9);
      db.stock[stockKey(t.dispenserId, m.id)] = { qty, cap, restockedAt: startOfDay(realNow) + 7 * 36e5 };
    });
    // today's sales so far take food out of the machine like any real order
    for (let k = 12; k >= 1; k--) {
      try { runCycle(null, realNow - k * 22 * 6e4 - 30 * 6e4, { truckId: k % 3 === 0 ? 'T-DUNE' : undefined, quiet: true }); } catch (e) { /* skip if a dish ran out */ }
    }
    clockOverride = null;
    log('system', 'Demo data loaded — all payments, refunds, hardware and cleaning are simulated');
    silent = false;
    return db;
  }

  window.ZAD = {
    load, reset, on: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    get db() { return db; },
    BOX_TYPES, boxKind, itemBox, PLANS, LIFECYCLE, EXTRA_STATUSES, CLEANING_STEPS, ORDER_FLOW,
    truck, machine, order, container, user, orderByCode, loyalty: (id) => (id ? (db.loyalty[id] || { userId: id, stamps: 0, lifetimeCycles: 0, rewardsRedeemed: 0, refundsTotal: 0 }) : null), cleanAt,
    session, currentUser, signIn, createUser, updatePrefs, findUserByPhone, setCardOnFile, normPhone,
    AD_PLANS, addAd, activeAds, stockOf, restock, restockTruck, partnerView, sendPromo,
    quote, placeOrder, checkOrderForDispense, dispense, setOrderStatus,
    normaliseContainerId, verifyContainer, returnContainer,
    cleaningStep, cleanAllDirty,
    setContainerStatus, registerContainers, toggleMachine, updateConfig, addTruck, addMenuItem, toggleMenuItem, setPlan, requestContainers, fulfilRequest,
    stats, truckStats, money, timeAgo, startOfDay, startOfMonth, parseOrderInput
  };
})();
