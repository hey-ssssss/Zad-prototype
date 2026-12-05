/* Customer website / mobile web app: home, marketplace, cart & checkout, order tracking, rewards, stations, profile. */
(function () {
  'use strict';
  const { esc, money, icon, qr, pill, simTag, fmtTime, fmtDateTime, methodLabel, stamps, rewardMessage } = UI;
  const VIEWS = (window.VIEWS = window.VIEWS || {});
  const CART_KEY = 'zad_cart_v3';

  /* ---------- cart (kept in this browser) ---------- */
  function getCart() {
    try { return Object.assign({ truckId: null, items: {}, reusable: true, method: 'card' }, JSON.parse(localStorage.getItem(CART_KEY) || '{}')); }
    catch (e) { return { truckId: null, items: {}, reusable: true, method: 'card' }; }
  }
  function setCart(c) { localStorage.setItem(CART_KEY, JSON.stringify(c)); APP.rerender(); }
  const cartCount = () => Object.values(getCart().items).reduce((s, n) => s + n, 0);
  const cartItems = (c) => Object.entries(c.items).filter(([, q]) => q > 0).map(([menuItemId, qty]) => ({ menuItemId, qty }));
  window.CART = { getCart, cartCount };

  UI.act({
    addItem(el) {
      const m = ZAD.db.menu.find((x) => x.id === el.dataset.id);
      if (!m) return;
      const c = getCart();
      if (c.truckId && c.truckId !== m.truckId && cartItems(c).length) {
        UI.toast(`Started a new cart for ${ZAD.truck(m.truckId).name} (one truck per order)`);
        c.items = {};
      }
      c.truckId = m.truckId;
      c.items[m.id] = (c.items[m.id] || 0) + 1;
      setCart(c);
    },
    decItem(el) {
      const c = getCart();
      const id = el.dataset.id;
      c.items[id] = Math.max(0, (c.items[id] || 0) - 1);
      if (!c.items[id]) delete c.items[id];
      setCart(c);
    },
    toggleReusable() { const c = getCart(); c.reusable = !c.reusable; setCart(c); },
    payMethod(el) { const c = getCart(); c.method = el.value; localStorage.setItem(CART_KEY, JSON.stringify(c)); },
    clearCart() { setCart({ truckId: null, items: {}, reusable: true, method: 'card' }); },
    checkout() {
      const c = getCart();
      const u = ZAD.currentUser();
      const q = ZAD.quote({ userId: u && u.id, truckId: c.truckId, items: cartItems(c), reusable: c.reusable });
      if (!q.lines.length) throw new Error('Your cart is empty');
      UI.modal(`<div class="center stack" style="padding:10px 0">
        <div class="success-burst" style="background:var(--mint)"><span style="width:40px;height:40px;border:4px solid var(--forest);border-right-color:transparent;border-radius:50%;animation:spin .8s linear infinite"></span></div>
        <h3>Processing payment…</h3><p class="muted">${money(q.total)} · ${methodLabel(c.method)} ${simTag('Simulated gateway')}</p></div>`);
      setTimeout(() => UI.safely(() => {
        const o = ZAD.placeOrder({ userId: u && u.id, truckId: c.truckId, items: cartItems(c), reusable: c.reusable, channel: 'web', method: c.method });
        UI.closeModal();
        rememberPhoneOrder(o.id);
        localStorage.setItem(CART_KEY, JSON.stringify({ truckId: null, items: {}, reusable: true, method: c.method }));
        UI.toast(`Payment approved (simulated) · order ${o.code}`);
        APP.go(`#/order/${o.id}`);
      }), 1100);
    },
    signInAs(el) { ZAD.signIn(el.dataset.id); UI.toast(`Signed in as ${ZAD.user(el.dataset.id).name}`); APP.go(el.dataset.next || '#/rewards'); },
    signOut() { ZAD.signIn(null); UI.toast('Signed out — you can keep ordering as a guest'); APP.go('#/'); },
    createAccount(data) {
      const u = ZAD.createUser(data);
      ZAD.signIn(u.id);
      UI.toast(`Welcome to Zad, ${u.name}!`);
      APP.go('#/rewards');
    },
    savePrefs(el) {
      const u = ZAD.currentUser(); if (!u) return;
      ZAD.updatePrefs(u.id, { [el.name]: el.checked });
      UI.toast('Notification preferences saved');
    },
    phoneSend(el) {
      const kind = el.dataset.kind;
      const msg = { zad: kind, payload: el.dataset.payload || null, id: el.dataset.id || null, userId: el.dataset.user || null };
      if (sendToMachine(msg)) {
        UI.toast(kind === 'returnContainer' ? `Scanning ${msg.id} at Machine 2…` : kind === 'scanOrder' ? 'Scanning at Machine 1…' : 'Phone scanned at Machine 1');
        return;
      }
      // Not inside the Machine + Phone screen: open the matching machine page instead
      if (kind === 'scanOrder') APP.go(`#/m1/scan/${ZAD.parseOrderInput(msg.payload).code}`);
      else if (kind === 'returnContainer') APP.go(`#/m2/scan/${msg.id}`);
      else APP.go('#/m1');
    },
    filterArea(el) { APP.go(el.dataset.area ? `#/trucks?area=${encodeURIComponent(el.dataset.area)}` : '#/trucks'); }
  });

  /* ---------- shared bits ---------- */
  function truckCard(t) {
    const items = ZAD.db.menu.filter((m) => m.truckId === t.id && m.available);
    const from = items.length ? Math.min(...items.map((m) => m.price)) : 0;
    const disp = ZAD.machine(t.dispenserId);
    const clean = ZAD.cleanAt(t.dispenserId).length;
    return `<a class="truck-card" href="#/truck/${t.id}">
      <div class="art" style="background:${esc(t.color || '#E4ECDB')}">${esc(t.emoji)}<span class="pill s-ok">Reusable ✓</span></div>
      <div class="body"><h3>${esc(t.name)}</h3>
        <div class="muted small">${esc(t.cuisine)}</div>
        <div class="row between small" style="margin-top:8px"><span>${icon.map.replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px"')} ${esc(t.area)}</span><b>from ${money(from)}</b></div>
        <div class="tiny muted" style="margin-top:4px">${clean} clean containers at ${esc(disp ? disp.short : '—')}</div>
      </div></a>`;
  }

  function sectionHead(title, sub, link) {
    return `<div class="row between" style="margin-bottom:16px;align-items:flex-end"><div><h2>${title}</h2>${sub ? `<p class="muted" style="margin:0">${sub}</p>` : ''}</div>${link || ''}</div>`;
  }

  function phoneRewards(count, name, sample) {
    return `<div class="phone"><div class="scr">
      <div class="small muted" style="text-align:left;margin:-14px 0 8px 6px;font-weight:700">9:41</div>
      ${rewardsPanel(count, name, sample)}
    </div></div>`;
  }

  let lastSeenStamps = null;
  function rewardsPanel(count, name, sample, popNew) {
    const msg = rewardMessage(count);
    const need = ZAD.db.config.rewardAfter;
    let pop = 0;
    if (popNew) { if (lastSeenStamps !== null && count > lastSeenStamps) pop = count; lastSeenStamps = count; }
    return `
      ${UI.logo({ size: 24 })}
      <h3 style="margin:10px 0 2px">My Rewards</h3>
      <div class="tiny muted" style="margin-bottom:12px">${sample ? 'Sample account' : esc(name)} · Reuse more. Get rewarded.</div>
      ${stamps(count, { pop })}
      <div class="card tint" style="margin-top:12px;padding:12px;text-align:left">
        <div class="row" style="gap:8px;flex-wrap:nowrap"><span style="color:var(--forest);width:26px;flex:none">${icon.gift}</span><b style="font-size:.9rem;line-height:1.2">${esc(msg.title)}</b></div>
        <div class="tiny muted" style="margin-top:4px">${esc(msg.body)}</div>
      </div>
      <div class="grid g2" style="gap:8px;margin-top:10px;text-align:left">
        <div class="card flat" style="padding:8px 10px"><div class="tiny muted">Completed cycles</div><b>${count} / ${need + 1}</b></div>
        <div class="card flat" style="padding:8px 10px"><div class="tiny muted">Next refund</div><b>${money(count >= need ? ZAD.db.config.packagingFee : ZAD.db.config.deposit)}</b></div>
      </div>`;
  }

  /* ---------- phone ↔ machine link ---------- */
  const PHONE_ORDERS_KEY = 'zad_phone_orders';
  function phoneOrderIds() { try { return JSON.parse(localStorage.getItem(PHONE_ORDERS_KEY) || '[]'); } catch (e) { return []; } }
  function rememberPhoneOrder(id) { try { localStorage.setItem(PHONE_ORDERS_KEY, JSON.stringify(phoneOrderIds().concat(id).slice(-30))); } catch (e) { /* ignore */ } }
  function myOrders() {
    const u = ZAD.currentUser();
    const mine = new Set(phoneOrderIds());
    return ZAD.db.orders.filter((o) => (u && o.userId === u.id) || (!o.userId && mine.has(o.id)));
  }
  const openContainers = (o) => o.containerIds.filter((id) => !o.returnedIds.includes(id) && !o.lostIds.includes(id));

  // Buttons on the phone that "scan" at a machine. Inside the Machine + Phone screen they talk to the machine next to the phone.
  function sendToMachine(msg) {
    if (UI.EMBED && window.parent !== window) {
      window.parent.postMessage(msg, location.origin === 'null' ? '*' : location.origin);
      return true;
    }
    return false;
  }

  /* ---------- push notifications on the phone ---------- */
  let phoneSnap = null;
  function snapshotPhone() {
    const u = ZAD.currentUser();
    const orders = myOrders();
    const ids = new Set(orders.map((o) => o.id));
    return {
      userId: u ? u.id : null,
      orders: Object.fromEntries(orders.map((o) => [o.id, { status: o.status, dispensed: !!o.dispensedAt }])),
      refunds: new Set(ZAD.db.refunds.filter((r) => ids.has(r.orderId)).map((r) => r.id))
    };
  }
  function showPush(title, body, kind) {
    document.querySelectorAll('.push').forEach((p) => p.remove());
    const el = document.createElement('div');
    el.className = 'push' + (kind ? ' ' + kind : '');
    el.innerHTML = `<div class="push-icon">${UI.leafMark(22, '#fff')}</div><div><div class="push-app">ZAD · now</div><b>${esc(title)}</b><div>${esc(body)}</div></div>`;
    if (window.PHONE_I18N) PHONE_I18N.translate(el);
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('out'), 4300);
    setTimeout(() => el.remove(), 4800);
  }
  function checkPhoneChanges() {
    const prev = phoneSnap;
    phoneSnap = snapshotPhone();
    if (!prev || prev.userId !== phoneSnap.userId) return;
    const queue = [];
    const push = (...a) => queue.push(a); // several changes at once → show only the latest
    myOrders().forEach((o) => {
      const t = ZAD.truck(o.truckId);
      const before = prev.orders[o.id];
      if (!before) { push(`Order ${o.code} confirmed`, `${money(o.total)} paid · ${t.name}${o.channel === 'kiosk' ? ' (at the machine)' : ''}`); return; }
      if (!before.dispensed && o.dispensedAt) push('Your meal is ready 🍽️', `${o.code} is waiting in the Zad station tray — take it now`, 'hl');
      if (before.status !== o.status) {
        if (o.status === 'ACCEPTED') push(`${t.name} accepted your order`, `${o.code} is in the queue`);
        if (o.status === 'READY') push('Your meal is ready! ' + (o.lines[0] ? o.lines[0].emoji : ''), `Collect ${o.code} at ${t.name}`, 'hl');
        if (o.status === 'CANCELLED') push('Order cancelled', `${money(o.total)} refunded to your ${UI.methodLabel(o.paymentMethod)}`);
      }
    });
    ZAD.db.refunds.forEach((r) => {
      if (!r.containerId || prev.refunds.has(r.id) || !phoneSnap.refunds.has(r.id)) return;
      const st = ZAD.machine(r.machineId);
      const a = r.userId ? ZAD.loyalty(r.userId) : null;
      if (r.kind === 'reward') push(`🎁 ${money(r.amount)} refunded!`, 'Your 6th packaging use was free. Stamp card reset.', 'hl');
      else push(`${money(r.amount)} refunded`, `${r.containerId} returned at ${st ? st.short : 'a Zad station'}${a ? ` · ${a.stamps}/${ZAD.db.config.rewardAfter} stamps` : ''}`, 'hl');
    });
    if (queue.length) showPush(...queue[queue.length - 1]);
  }
  window.PHONE = {
    init() {
      phoneSnap = snapshotPhone();
      ZAD.on(() => setTimeout(checkPhoneChanges, 30));
      // the presentation on the Machine + Phone screen can show a notification or open a page on the phone
      window.addEventListener('message', (e) => {
        if (e.origin !== location.origin || e.source !== window.parent) return;
        const d = e.data;
        if (!d || typeof d !== 'object') return;
        if (d.zad === 'push' && typeof d.title === 'string') showPush(d.title, String(d.body || ''), d.hl ? 'hl' : '');
        if (d.zad === 'nav' && typeof d.hash === 'string' && /^#\/[\w/-]*$/.test(d.hash)) APP.go(d.hash);
      });
    }
  };

  /* ---------- SETTINGS (phone) ---------- */
  VIEWS.settings = {
    iface: 'customer', title: 'Settings',
    render() {
      return `<div class="wrap"><section class="block stack" style="padding-top:18px">
        <h2 style="margin:0">Settings</h2>
        ${UI.langCard()}
        ${ZAD.currentUser() ? '<a class="card flat row between" href="#/profile" style="text-decoration:none;color:inherit"><b>Profile & history</b><span>›</span></a>' : ''}
        <div class="card small muted"><b style="color:var(--ink)">About</b><div>Zad prototype · payments, refunds and machines are simulated.</div></div>
      </section></div>`;
    }
  };
  UI.act({ phoneLang(el) { if (window.PHONE_I18N) { PHONE_I18N.set(el.dataset.l); APP.rerender(); } } });

  /* ---------- HOME ---------- */
  VIEWS.home = {
    iface: 'customer', title: 'Reusable meals',
    render() {
      const s = ZAD.stats();
      const u = ZAD.currentUser();
      const acct = u ? ZAD.loyalty(u.id) : null;
      const cfg = ZAD.db.config;
      const trucks = ZAD.db.trucks.filter((t) => t.active);
      const returns = ZAD.db.machines.filter((m) => m.type === 'return');
      return `
      <div class="wrap">
        <section class="hero">
          <div>
            <span class="eyebrow">${icon.leaf} Reusable meals · Doha pilot</span>
            <h1>Good food.<br><span>Less waste.</span></h1>
            <p class="lead">Order from Doha's food trucks in a clean stainless-steel Zad container. Return it to any Zad station and get <b>${money(cfg.deposit)} back instantly</b>. Every ${UI.ordinal(cfg.rewardAfter + 1)} packaging use is free.</p>
            <div class="row"><a class="btn btn-primary btn-lg" href="#/trucks">${icon.truck} Order now</a><a class="btn btn-ghost btn-lg" href="#/stations">${icon.map} Find a return station</a></div>
            <div class="hero-stats">
              <div><b>${s.returns}</b><span>containers reused</span></div>
              <div><b>${(s.gramsAvoided / 1000).toFixed(1)} kg</b><span>single-use packaging avoided*</span></div>
              <div><b>${UI.pct(s.returnRate)}</b><span>return rate</span></div>
            </div>
            <p class="tiny muted" style="margin-top:10px">*Estimate: ${cfg.gramsPerSingleUse} g per disposable container replaced. Demo data.</p>
          </div>
          <div class="hero-art"><div class="blob"></div>${phoneRewards(acct ? acct.stamps : 6, u ? u.name : '', !acct)}</div>
        </section>
      </div>

      <section class="block"><div class="wrap">
        ${sectionHead('How Zad works', 'Browse → Order → Pay → Collect → Eat → Return → Refund → Rewards → Repeat')}
        <div class="steps">
          <div class="step"><span class="n">1</span><div class="ic">${icon.cart}</div><h4>Order &amp; pay</h4><p>Pick a meal from a participating truck. Reusable packaging adds ${money(cfg.packagingFee)}.</p></div>
          <div class="step"><span class="n">2</span><div class="ic">${icon.box}</div><h4>Collect</h4><p>Machine 1 dispenses a clean container to the truck. Your meal is served in it.</p></div>
          <div class="step"><span class="n">3</span><div class="ic">${icon.recycle}</div><h4>Return</h4><p>Drop it at any Zad return station. It's washed, sanitised and inspected.</p></div>
          <div class="step"><span class="n">4</span><div class="ic">${icon.gift}</div><h4>Get rewarded</h4><p>${money(cfg.deposit)} back instantly, plus a stamp. ${cfg.rewardAfter} stamps = your next one is free.</p></div>
        </div>
      </div></section>

      <section class="block"><div class="wrap grid g2" style="align-items:stretch">
        <div class="card">
          <h3>${icon.cash.replace('<svg', '<svg style="width:22px;height:22px"')} Where your ${money(cfg.packagingFee)} goes</h3>
          <div class="split" style="margin:14px 0 10px">
            <div style="flex:${cfg.deposit};background:var(--forest)">${money(cfg.deposit)} back to you</div>
            <div style="flex:${cfg.packagingFee - cfg.deposit};background:var(--sage)">${money(cfg.packagingFee - cfg.deposit)}</div>
          </div>
          <p class="small muted">${money(cfg.deposit)} is a refundable deposit, returned when you bring the container back. ${money(cfg.packagingFee - cfg.deposit)} covers washing, sanitising, maintenance and the technology. Your ${UI.ordinal(cfg.rewardAfter + 1)} return refunds the full ${money(cfg.packagingFee)}.</p>
          <div class="table-wrap"><table><thead><tr><th>Cycle</th><th class="num">Pay</th><th class="num">Refund</th><th class="num">Net cost</th></tr></thead><tbody>
            <tr><td>1 – ${cfg.rewardAfter}</td><td class="num">${money(cfg.packagingFee)}</td><td class="num">${money(cfg.deposit)}</td><td class="num">${money(cfg.packagingFee - cfg.deposit)}</td></tr>
            <tr><td><b>${cfg.rewardAfter + 1} · Reward</b></td><td class="num">${money(cfg.packagingFee)}</td><td class="num"><b>${money(cfg.packagingFee)}</b></td><td class="num"><b>${money(0)}</b></td></tr>
          </tbody></table></div>
        </div>
        <div class="card">
          <h3>${icon.shield.replace('<svg', '<svg style="width:22px;height:22px"')} Clean every time</h3>
          <p class="small muted">A container can't be dispensed again until every stage below is recorded and it passes inspection.</p>
          <ol class="checklist" style="margin-top:10px">${ZAD.CLEANING_STEPS.map((st, i) => `<li class="done"><span class="st">${i + 1}</span>${esc(st.label)}<span class="rd">${esc(st.reading)}</span></li>`).join('')}</ol>
          <p class="tiny muted" style="margin-top:8px">Readings shown are simulated for the prototype.</p>
        </div>
      </div></section>

      <section class="block"><div class="wrap">
        ${sectionHead('Participating food trucks', `${trucks.length} trucks in the pilot`, '<a class="btn btn-ghost btn-sm" href="#/trucks">See all</a>')}
        <div class="grid auto">${trucks.map(truckCard).join('')}</div>
      </div></section>

      <section class="block"><div class="wrap">
        ${sectionHead('Return stations', 'Return your container at any of them', '<a class="btn btn-ghost btn-sm" href="#/stations">Open map</a>')}
        <div class="grid auto">${returns.map((m) => `<div class="card flat"><div class="row between"><b>${esc(m.area)}</b>${pill(m.status, m.status === 'ONLINE' ? 'Open' : 'Maintenance')}</div><div class="small muted">${esc(m.name)}</div></div>`).join('')}</div>
      </div></section>`;
    }
  };

  /* ---------- TRUCK LIST ---------- */
  VIEWS.trucks = {
    iface: 'customer', title: 'Food trucks',
    render(r) {
      const area = r.query.get('area') || '';
      const areas = [...new Set(ZAD.db.trucks.map((t) => t.area))];
      const trucks = ZAD.db.trucks.filter((t) => t.active && (!area || t.area === area));
      return `<div class="wrap"><section class="block">
        ${sectionHead('Food trucks', 'Every truck here serves in reusable Zad containers')}
        <div class="row" style="margin-bottom:18px">
          <button class="btn btn-sm ${!area ? 'btn-primary' : 'btn-ghost'}" data-act="filterArea" data-area="">All</button>
          ${areas.map((a) => `<button class="btn btn-sm ${a === area ? 'btn-primary' : 'btn-ghost'}" data-act="filterArea" data-area="${esc(a)}">${esc(a)}</button>`).join('')}
        </div>
        <div class="grid auto">${trucks.map(truckCard).join('') || '<p class="muted">No trucks here yet.</p>'}</div>
      </section></div>`;
    }
  };

  /* ---------- TRUCK MENU ---------- */
  VIEWS.truck = {
    iface: 'customer', title: 'Menu',
    render(r) {
      const t = ZAD.truck(r.params[0]);
      if (!t) return `<div class="wrap block"><p>Truck not found. <a href="#/trucks">Back to trucks</a></p></div>`;
      const c = getCart();
      const items = ZAD.db.menu.filter((m) => m.truckId === t.id);
      const cats = [...new Set(items.map((m) => m.category))];
      const mine = c.truckId === t.id ? c.items : {};
      const n = Object.values(mine).reduce((s, x) => s + x, 0);
      let subtotal = 0;
      Object.entries(mine).forEach(([id, q]) => { const m = items.find((x) => x.id === id); if (m) subtotal += m.price * q; });
      return `<div class="wrap"><section class="block">
        <a href="#/trucks" class="small" style="text-decoration:none">${icon.arrowL.replace('<svg', '<svg style="width:16px;height:16px;vertical-align:-3px"')} All trucks</a>
        <div class="card" style="margin:12px 0 22px;display:flex;gap:18px;align-items:center;background:${esc(t.color)};box-shadow:none">
          <div style="font-size:72px;line-height:1">${esc(t.emoji)}</div>
          <div><h1 style="font-size:2rem;margin:0">${esc(t.name)}</h1><div class="muted">${esc(t.cuisine)} · ${esc(t.area)}</div>
          <div class="row small" style="margin-top:8px"><span class="pill s-ok">Reusable packaging</span><span class="muted">Containers from ${esc(ZAD.machine(t.dispenserId).short)} · ${ZAD.cleanAt(t.dispenserId).length} clean now</span></div></div>
        </div>
        ${cats.map((cat) => `<h3 style="margin-top:22px">${esc(cat)}</h3><div class="grid g2">${items.filter((m) => m.category === cat).map((m) => {
          const q = mine[m.id] || 0;
          return `<div class="menu-item" style="${m.available ? '' : 'opacity:.5'}">
            <div class="emo">${esc(m.emoji)}</div>
            <div class="info"><h4>${esc(m.name)}</h4><div class="small muted dish-desc">${esc(m.desc)}</div>
              <div class="row between" style="margin-top:6px"><span class="price">${money(m.price)}</span>
              ${!m.available ? '<span class="pill s-CANCELLED">Sold out</span>' : q ? `<span class="qty"><button class="icon-btn" data-act="decItem" data-id="${m.id}" aria-label="Remove one">−</button><b>${q}</b><button class="icon-btn" data-act="addItem" data-id="${m.id}" aria-label="Add one">+</button></span>` : `<button class="btn btn-sm btn-primary" data-act="addItem" data-id="${m.id}">${icon.plus} Add</button>`}
              </div>
              ${m.needsContainer ? '' : '<div class="tiny muted">No Zad container needed</div>'}
            </div></div>`;
        }).join('')}</div>`).join('')}
        ${n ? `<div class="cart-bar"><div class="inner"><b>${n} item${n > 1 ? 's' : ''}</b><span style="opacity:.8">${money(subtotal)} + packaging</span><span class="spacer"></span><a class="btn" href="#/cart">View cart ${icon.arrowR}</a></div></div>` : ''}
      </section></div>`;
    }
  };

  /* ---------- CART / CHECKOUT ---------- */
  VIEWS.cart = {
    iface: 'customer', title: 'Cart',
    render() {
      const c = getCart();
      const u = ZAD.currentUser();
      const items = cartItems(c);
      if (!c.truckId || !items.length) {
        return `<div class="wrap block center" style="padding:70px 0"><div class="success-burst" style="background:var(--mint);color:var(--forest)">${icon.cart}</div><h2 style="margin-top:16px">Your cart is empty</h2><p class="muted">Pick a food truck to get started.</p><a class="btn btn-primary" href="#/trucks">Browse food trucks</a></div>`;
      }
      let q;
      try { q = ZAD.quote({ userId: u && u.id, truckId: c.truckId, items, reusable: c.reusable }); }
      catch (e) { return `<div class="wrap block"><div class="notice err">${esc(e.message)}</div><button class="btn" data-act="clearCart">Clear cart</button></div>`; }
      const cfg = ZAD.db.config;
      const acct = u ? ZAD.loyalty(u.id) : null;
      return `<div class="wrap"><section class="block">
        <h2>Checkout</h2>
        <div class="grid g2" style="align-items:start;grid-template-columns:1.2fr .8fr">
          <div class="stack">
            <div class="card">
              <div class="card-head"><h3>${esc(q.truck.emoji)} ${esc(q.truck.name)}</h3><a class="small" href="#/truck/${q.truck.id}">Add more</a></div>
              ${q.lines.map((l) => `<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line)">
                <span style="font-size:28px">${esc(l.emoji)}</span><div style="flex:1"><b>${esc(l.name)}</b><div class="small muted">${money(l.price)} each${l.needsContainer ? '' : ' · no container'}</div></div>
                <span class="qty"><button class="icon-btn" data-act="decItem" data-id="${l.menuItemId}">−</button><b>${l.qty}</b><button class="icon-btn" data-act="addItem" data-id="${l.menuItemId}">+</button></span>
                <b style="min-width:70px;text-align:right">${money(l.price * l.qty)}</b></div>`).join('')}
            </div>
            <div class="card">
              <h3>Packaging</h3>
              <div class="toggle-card ${c.reusable ? 'on' : ''}" data-act="toggleReusable" role="switch" aria-checked="${c.reusable}">
                <div style="width:46px;height:46px;border-radius:14px;background:var(--mint);display:grid;place-items:center;color:var(--forest)">${icon.box}</div>
                <div style="flex:1"><b>Reusable Zad container</b><div class="small muted">${money(cfg.packagingFee)} per container · ${money(cfg.deposit)} back when you return it</div></div>
                <input type="checkbox" ${c.reusable ? 'checked' : ''} tabindex="-1" style="width:22px;height:22px;accent-color:var(--forest)">
              </div>
              ${c.reusable ? '' : '<div class="notice warn" style="margin-top:10px">' + icon.alert + '<span>The truck will use single-use packaging. You won\'t earn a loyalty stamp for this order.</span></div>'}
            </div>
            <div class="card">
              <h3>Payment method ${simTag()}</h3>
              <div class="grid g3" style="gap:10px">
                ${['card', 'apple_pay', 'google_pay'].map((m) => `<label class="pay-opt"><input type="radio" name="pm" value="${m}" data-change="payMethod" ${c.method === m ? 'checked' : ''}>${methodLabel(m)}</label>`).join('')}
              </div>
              <p class="tiny muted" style="margin:10px 0 0">No real card is charged. The prototype uses a simulated payment gateway; refunds go back to the same method.</p>
            </div>
          </div>
          <div class="card" style="position:sticky;top:130px">
            <h3>Order summary</h3>
            <div class="summary-line"><span>Meals</span><b>${money(q.mealSubtotal)}</b></div>
            <div class="summary-line"><span>Reusable packaging × ${q.containerCount}</span><b>${money(q.packagingFee)}</b></div>
            ${q.containerCount ? `<div class="summary-line small muted"><span>Refundable on return</span><span>${money(q.containerCount * q.depositPer)}${q.rewardsOnReturn ? ` + ${money(q.rewardsOnReturn * (q.feePer - q.depositPer))} reward` : ''}</span></div>` : ''}
            <div class="summary-line small muted"><span>Discounts</span><span>None available</span></div>
            <div class="summary-line total"><span>Total to pay</span><span>${money(q.total)}</span></div>
            ${acct ? (q.rewardsOnReturn ? `<div class="notice ok" style="margin-top:12px">${icon.gift}<span><b>Reward ready!</b> This is your ${UI.ordinal(cfg.rewardAfter + 1)} eligible use — return the container to get the full ${money(cfg.packagingFee)} back.</span></div>` : `<div class="notice info" style="margin-top:12px">${icon.sparkle}<span>You have <b>${acct.stamps}/${cfg.rewardAfter}</b> stamps. Return this container to earn one more.</span></div>`)
              : `<div class="notice info" style="margin-top:12px">${icon.user}<span>Ordering as a guest — you'll still get your deposit back. <a href="#/signin">Sign in</a> to collect loyalty stamps.</span></div>`}
            <button class="btn btn-primary btn-lg btn-block" style="margin-top:14px" data-act="checkout">Pay ${money(q.total)}</button>
            <button class="btn btn-ghost btn-sm btn-block" style="margin-top:8px" data-act="clearCart">Clear cart</button>
          </div>
        </div>
      </section></div>`;
    }
  };

  /* ---------- ORDER CONFIRMATION / TRACKING ---------- */
  function orderSteps(o) {
    const at = (s) => { const h = o.history.find((x) => x.status === s); return h ? h.at : null; };
    const allBack = o.containerCount > 0 && o.returnedIds.length + o.lostIds.length >= o.containerCount;
    const lastReturn = ZAD.db.refunds.filter((r) => r.orderId === o.id && r.containerId).reduce((m, r) => Math.max(m, r.at), 0);
    const steps = [
      { label: 'Paid', sub: `${money(o.total)} · ${methodLabel(o.paymentMethod)} (simulated)`, at: o.createdAt },
      o.containerCount ? { label: 'Containers dispensed', sub: 'Machine 1 releases clean containers to the truck', at: o.dispensedAt } : null,
      { label: 'Accepted by the truck', at: at('ACCEPTED') },
      { label: 'Preparing', at: at('PREPARING') },
      { label: 'Ready for collection', at: at('READY') },
      { label: 'Collected', at: at('COMPLETED') },
      o.containerCount ? { label: 'Container returned', sub: 'Refund issued at a return station', at: allBack ? lastReturn : null } : null
    ].filter(Boolean);
    const firstOpen = steps.findIndex((s) => !s.at);
    return `<ol class="timeline">${steps.map((s, i) => `<li class="${s.at ? 'done' : i === firstOpen ? 'now' : ''}"><span class="dot">${s.at ? '✓' : i + 1}</span><div><b>${esc(s.label)}</b>${s.at ? ` <span class="small muted">${fmtTime(s.at)}</span>` : ''}${s.sub ? `<div class="small muted">${esc(s.sub)}</div>` : ''}</div></li>`).join('')}</ol>`;
  }

  function nextDemoStep(o) {
    if (o.status === 'CANCELLED') return '';
    const open = o.containerIds.filter((id) => !o.returnedIds.includes(id) && !o.lostIds.includes(id));
    let html = '';
    if (UI.EMBED) {
      if (o.containerCount && !o.dispensedAt) html = `<b>Next:</b> show this QR at Machine 1. <button class="btn btn-sm btn-primary" data-act="phoneSend" data-kind="scanOrder" data-payload="ZAD|${o.code}|${o.token}">${icon.qr} Scan at Machine 1</button>`;
      else if (['PENDING', 'ACCEPTED', 'PREPARING'].includes(o.status)) html = `<b>Being prepared…</b> You'll get a notification when it's ready. <span class="tiny">(Demo: the truck uses the Food truck tab.)</span>`;
      else if (open.length) html = `<b>Enjoy!</b> Then return <b class="mono">${open[0]}</b>. <button class="btn btn-sm btn-primary" data-act="phoneSend" data-kind="returnContainer" data-id="${open[0]}">${icon.recycle} Return at Machine 2</button>`;
      else if (o.containerCount) html = `<b>All returned.</b> <a class="btn btn-sm btn-primary" href="#/wallet">My Zad</a>`;
    } else if (o.containerCount && !o.dispensedAt) html =`<b>Next:</b> scan this order at Machine 1 so it dispenses ${o.containerCount} clean container${o.containerCount > 1 ? 's' : ''} to the truck. <a class="btn btn-sm btn-primary" href="#/m1/scan/${o.code}">Open Machine 1</a>`;
    else if (['PENDING', 'ACCEPTED', 'PREPARING'].includes(o.status)) html = `<b>Next:</b> the truck accepts, prepares and marks the order ready. <a class="btn btn-sm btn-primary" href="#/truck-dash/${o.truckId}">Open truck dashboard</a>`;
    else if (open.length) html = `<b>Next:</b> after eating, return container <b class="mono">${open[0]}</b> at a return station. <a class="btn btn-sm btn-primary" href="#/m2/scan/${open[0]}">Open Machine 2</a>`;
    else if (o.containerCount) html = `<b>Done!</b> Every container is back. <a class="btn btn-sm btn-primary" href="#/rewards">See rewards</a> <a class="btn btn-sm btn-ghost" href="#/admin">Admin dashboard</a>`;
    return html ? `<div class="notice sim" style="align-items:center;flex-wrap:wrap">${icon.info}<span style="flex:1">${html}</span></div>` : '';
  }

  VIEWS.order = {
    iface: 'customer', title: 'Order', live: true,
    render(r) {
      const o = ZAD.order(r.params[0]) || ZAD.orderByCode(String(r.params[0] || '').toUpperCase());
      if (!o) return `<div class="wrap block"><p>Order not found. <a href="#/profile">Your orders</a></p></div>`;
      const t = ZAD.truck(o.truckId);
      const refunds = ZAD.db.refunds.filter((x) => x.orderId === o.id);
      const payload = `ZAD|${o.code}|${o.token}`;
      return `<div class="wrap"><section class="block">
        <div class="row between" style="margin-bottom:14px">
          <div><div class="muted small">Order</div><h1 style="font-size:2.2rem;margin:0" class="mono">${esc(o.code)}</h1></div>
          ${pill(o.status, o.status === 'READY' ? 'Ready for collection' : o.status)}
        </div>
        ${nextDemoStep(o)}
        <div class="grid g3" style="margin-top:16px;align-items:start;grid-template-columns:auto 1fr 1fr">
          <div class="card center">
            ${qr(payload, { size: 190 })}
            <div class="small" style="margin-top:8px"><b>Show at Machine 1 or the truck</b></div>
            <div class="tiny muted">Single-use code · can't be redeemed twice</div>
          </div>
          <div class="card"><h3>${esc(t.emoji)} ${esc(t.name)}</h3>
            <div class="small muted" style="margin-bottom:10px">${esc(t.area)} · ordered ${fmtDateTime(o.createdAt)} · ${o.channel === 'kiosk' ? 'Machine 1 kiosk' : 'website'}</div>
            ${orderSteps(o)}
          </div>
          <div class="stack">
            <div class="card"><h3>Receipt</h3>
              ${o.lines.map((l) => `<div class="summary-line small"><span>${l.qty} × ${esc(l.name)}</span><span>${money(l.price * l.qty)}</span></div>`).join('')}
              <div class="summary-line small"><span>Reusable packaging × ${o.containerCount}</span><span>${money(o.packagingFee)}</span></div>
              <div class="summary-line total"><span>Paid</span><span>${money(o.total)}</span></div>
              ${refunds.map((x) => `<div class="summary-line small" style="color:var(--forest)"><span>${x.kind === 'reward' ? '🎁 Reward refund' : x.kind === 'cancellation' ? 'Cancellation refund' : 'Deposit refund'} ${x.containerId ? `<span class="mono">${x.containerId}</span>` : ''}</span><b>− ${money(x.amount)}</b></div>`).join('')}
            </div>
            ${o.containerCount ? `<div class="card"><h3>Your containers</h3>
              ${o.containerIds.map((id) => { const c = ZAD.container(id); const rf = refunds.find((x) => x.containerId === id); const lost = o.lostIds.includes(id);
                return `<div class="row between" style="padding:6px 0"><span class="mono"><b>${id}</b></span>${rf ? pill('COMPLETED', `Returned · ${money(rf.amount)} back`) : lost ? pill('LOST', 'Lost · deposit kept') : pill(c ? c.status : 'IN_USE')}</div>`; }).join('')}
              <div class="divider"></div>
              <div class="small"><b>How to return:</b> finish your meal, then scan the QR on the lid at any Zad return station and drop the container in the slot. Your ${money(o.depositPer)} deposit is refunded instantly. <a href="#/stations">Find a station</a></div>
            </div>` : ''}
          </div>
        </div>
      </section></div>`;
    }
  };

  /* ---------- MY ZAD (phone home screen: rewards + member QR + live orders) ---------- */
  VIEWS.wallet = {
    iface: 'customer', title: 'My Zad', live: true,
    render() {
      const u = ZAD.currentUser();
      const orders = myOrders().sort((a, b) => b.createdAt - a.createdAt);
      const live = orders.filter((o) => o.status !== 'CANCELLED' && (['PENDING', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status) || openContainers(o).length));
      const orderCards = live.map((o) => {
        const t = ZAD.truck(o.truckId);
        const open = openContainers(o);
        const needScan = o.containerCount && !o.dispensedAt;
        return `<div class="card" style="padding:14px">
          <div class="row between"><a href="#/order/${o.id}" class="mono" style="text-decoration:none"><b>${o.code}</b></a>${pill(o.status, o.status === 'READY' ? 'Ready' : o.status === 'COMPLETED' ? 'Collected' : o.status)}</div>
          <div class="small muted">${esc(t.emoji)} ${esc(t.name)} · ${money(o.total)}</div>
          ${needScan ? `<div class="row" style="margin-top:10px;flex-wrap:nowrap;align-items:center">${qr(`ZAD|${o.code}|${o.token}`, { size: 92 })}<div class="stack" style="flex:1"><span class="small">Show this QR at <b>Machine 1</b> to release your container.</span><button class="btn btn-sm btn-primary" data-act="phoneSend" data-kind="scanOrder" data-payload="ZAD|${o.code}|${o.token}">${icon.qr} Scan at Machine 1</button></div></div>` : ''}
          ${!needScan && ['PENDING', 'ACCEPTED', 'PREPARING'].includes(o.status) ? `<div class="small" style="margin-top:8px">⏳ ${esc(t.name)} is preparing your meal…</div>` : ''}
          ${o.status === 'READY' ? `<div class="notice ok" style="margin-top:8px">${icon.check}<span>Ready — collect it at ${esc(t.name)}.</span></div>` : ''}
          ${!needScan ? open.map((id) => `<div class="row between" style="margin-top:8px;gap:8px">${UI.barcode(id, { cls: 'sm' })}<span class="small" style="flex:1">${money(o.depositPer)} deposit</span><button class="btn btn-sm btn-ghost" data-act="phoneSend" data-kind="returnContainer" data-id="${id}">${icon.recycle} Return</button></div>`).join('') : ''}
        </div>`;
      }).join('');

      if (!u) {
        return `<div class="wrap"><section class="block stack">
          <div class="center">${UI.logo({ size: 28 })}<h2 style="margin-top:10px">Welcome to Zad</h2><p class="small muted">Sign in to collect stamps at every machine — or order as a guest.</p></div>
          ${ZAD.db.users.filter((x) => x.role === 'customer').map((x) => { const a = ZAD.loyalty(x.id); return `<button class="card flat" style="text-align:left;cursor:pointer;font:inherit;width:100%" data-act="signInAs" data-id="${x.id}" data-next="#/wallet"><div class="row"><span class="avatar">${esc(x.name[0])}</span><div style="flex:1"><b>${esc(x.name)}</b><div class="small muted">${a.stamps}/${ZAD.db.config.rewardAfter} stamps</div></div>${icon.arrowR.replace('<svg', '<svg style="width:18px"')}</div></button>`; }).join('')}
          <a class="btn btn-ghost btn-block" href="#/trucks">Order as a guest</a>
          ${orderCards ? `<h3>Your orders</h3>${orderCards}` : ''}
        </section></div>`;
      }
      const a = ZAD.loyalty(u.id);
      return `<div class="wrap"><section class="block stack" style="padding-top:18px">
        <div class="card center">${rewardsPanel(a.stamps, u.name, false, true)}
          <a class="btn btn-primary btn-block" style="margin-top:12px" href="#/profile">View My History</a></div>
        <div class="card" style="display:flex;gap:14px;align-items:center">
          ${qr(`ZADU|${u.id}`, { size: 96 })}
          <div class="stack" style="flex:1"><b>Your Zad pass</b><span class="small muted">Scan at any machine to collect stamps.</span>
          <button class="btn btn-sm btn-ghost" data-act="phoneSend" data-kind="scanPhone" data-user="${u.id}">${icon.phone} Scan at Machine 1</button></div>
        </div>
        ${orderCards ? `<h3 style="margin:6px 0 0">Active orders</h3>${orderCards}` : `<div class="card tint center"><p class="small" style="margin:0 0 10px">No active orders.</p><a class="btn btn-primary" href="#/trucks">${icon.cart} Order a meal</a></div>`}
      </section></div>`;
    }
  };

  /* ---------- REWARDS ---------- */
  VIEWS.rewards = {
    iface: 'customer', title: 'My rewards', live: true,
    render() {
      const u = ZAD.currentUser();
      const cfg = ZAD.db.config;
      if (!u) {
        return `<div class="wrap"><section class="block grid g2" style="align-items:center">
          <div><h2>Zad Rewards</h2><p class="muted">Sign in to keep a loyalty balance. Every completed purchase-and-return earns a stamp; after ${cfg.rewardAfter} stamps your next return refunds the full ${money(cfg.packagingFee)}.</p>
          <a class="btn btn-primary" href="#/signin">Sign in or create an account</a>
          <p class="small muted" style="margin-top:12px">Guests still get the ${money(cfg.deposit)} deposit back — an account is only needed for stamps.</p></div>
          <div class="hero-art" style="min-height:0"><div class="blob"></div>${phoneRewards(4, '', true)}</div>
        </section></div>`;
      }
      const a = ZAD.loyalty(u.id);
      const msg = rewardMessage(a.stamps);
      const refunds = ZAD.db.refunds.filter((r) => r.userId === u.id).sort((x, y) => y.at - x.at);
      const returns = refunds.filter((r) => r.kind !== 'cancellation');
      return `<div class="wrap"><section class="block">
        <div class="row between"><div><div class="muted small">Hello, ${esc(u.name)}</div><h2>My rewards</h2></div><a class="btn btn-ghost btn-sm" href="#/profile">Profile &amp; history</a></div>
        <div class="grid g2" style="align-items:start;margin-top:10px">
          <div class="card">
            <h3>${icon.gift.replace('<svg', '<svg style="width:22px;height:22px"')} ${esc(msg.title)}</h3>
            <p class="muted small">${esc(msg.body)}</p>
            <div style="margin:18px 0">${stamps(a.stamps)}</div>
            <div class="bar"><i style="width:${Math.min(100, (a.stamps / cfg.rewardAfter) * 100)}%"></i></div>
            <div class="row between small muted" style="margin-top:6px"><span>${a.stamps} of ${cfg.rewardAfter} stamps</span><span>Next refund: <b style="color:var(--forest)">${money(a.stamps >= cfg.rewardAfter ? cfg.packagingFee : cfg.deposit)}</b></span></div>
          </div>
          <div class="grid g2">
            <div class="kpi"><div class="lbl">Completed reuse cycles</div><div class="val">${a.lifetimeCycles}</div><div class="sub">lifetime</div></div>
            <div class="kpi"><div class="lbl">Free packaging uses</div><div class="val">${a.rewardsRedeemed}</div><div class="sub">rewards redeemed</div></div>
            <div class="kpi"><div class="lbl">Refunds received</div><div class="val">${money(a.refundsTotal)}</div><div class="sub">deposits + rewards</div></div>
            <div class="kpi hl"><div class="lbl">Single-use avoided*</div><div class="val">${a.lifetimeCycles}</div><div class="sub">≈ ${a.lifetimeCycles * cfg.gramsPerSingleUse} g of packaging</div></div>
          </div>
        </div>
        <div class="grid g2" style="margin-top:16px;align-items:start">
          <div class="card"><h3>Refund history</h3>
            ${returns.length ? `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Container</th><th>Station</th><th class="num">Refund</th></tr></thead><tbody>
            ${returns.map((r) => `<tr><td>${fmtDateTime(r.at)}</td><td class="mono">${r.containerId}</td><td>${esc((ZAD.machine(r.machineId) || {}).short || '')}</td><td class="num"><b>${money(r.amount)}</b>${r.kind === 'reward' ? ' 🎁' : ''}</td></tr>`).join('')}
            </tbody></table></div>` : '<p class="muted small">No returns yet — order a meal and bring the container back.</p>'}
          </div>
          <div class="card"><h3>How stamps work</h3>
            <ul class="small" style="padding-left:18px;margin:0">
              <li>One stamp per completed purchase <b>and</b> return.</li>
              <li>Buying without returning doesn't earn a stamp.</li>
              <li>A container can only be refunded once — duplicate scans earn nothing.</li>
              <li>Cancelled or refunded orders don't count.</li>
              <li>The reward is applied automatically on your ${UI.ordinal(cfg.rewardAfter + 1)} return, then the card resets.</li>
              <li>Your progress is the same on the website, app and every Zad machine.</li>
            </ul>
            <p class="tiny muted" style="margin-top:10px">*Environmental figures are estimates (${cfg.gramsPerSingleUse} g per disposable container), not verified results.</p>
          </div>
        </div>
      </section></div>`;
    }
  };

  /* ---------- STATIONS ---------- */
  const YOU = { x: 455, y: 250 };
  function stationMap(highlight) {
    const ms = ZAD.db.machines;
    return `<svg class="map" viewBox="0 0 600 380" role="img" aria-label="Map of Zad stations in Doha (schematic)">
      <path class="land" d="M0 0H600V380H0z" style="fill:#DCE8E3;stroke:none"/>
      <path class="land" d="M0 0 H520 C505 40 470 70 470 100 C470 130 500 150 495 180 C490 215 520 225 520 260 C520 300 470 320 470 380 H0 Z"/>
      <path class="road" d="M40 330 C150 280 250 230 330 200 S470 170 520 120"/>
      <path class="road" d="M60 60 C180 90 260 130 330 200 S420 300 480 360"/>
      <path class="road" d="M210 0 C200 120 210 250 250 380"/>
      <text x="540" y="200" style="fill:#6C8C8A;font-size:12px">Arabian Gulf</text>
      <circle class="you" cx="${YOU.x}" cy="${YOU.y}" r="7"/><circle cx="${YOU.x}" cy="${YOU.y}" r="14" fill="#2B6A88" opacity=".18"/>
      <text x="${YOU.x - 20}" y="${YOU.y + 26}" style="fill:#2B6A88">You (demo)</text>
      ${ms.map((m) => `<g class="pin" transform="translate(${m.x},${m.y})">
        <path class="${m.status !== 'ONLINE' ? 'pin-off' : m.type === 'dispenser' ? 'pin-disp' : 'pin-ret'}" d="M0 0 C-9 -12 -12 -16 -12 -22 A12 12 0 1 1 12 -22 C12 -16 9 -12 0 0Z" ${highlight === m.id ? 'stroke="#B8E62E" stroke-width="3"' : ''}/>
        <circle cx="0" cy="-22" r="4.5" fill="#fff"/>
        ${m.type === 'return' || m.id === 'M1-QU' ? `<text x="14" y="-18">${esc(m.area)}</text>` : ''}
      </g>`).join('')}
    </svg>`;
  }
  const distKm = (m) => (Math.hypot(m.x - YOU.x, m.y - YOU.y) * 0.045).toFixed(1);

  VIEWS.stations = {
    iface: 'customer', title: 'Return stations', live: true,
    render() {
      const ms = ZAD.db.machines.slice().sort((a, b) => distKm(a) - distKm(b));
      return `<div class="wrap"><section class="block">
        ${sectionHead('Zad stations', 'Return containers at any return station · dispensers serve the food trucks next to them')}
        <div class="grid g2" style="align-items:start;grid-template-columns:1.2fr .8fr">
          <div class="card" style="padding:12px">${stationMap()}
            <div class="legend"><span><i style="background:var(--forest)"></i>Return station</span><span><i style="background:#C98A1B"></i>Dispenser</span><span><i style="background:var(--red)"></i>Maintenance</span><span><i style="background:#2B6A88"></i>Your demo location</span></div>
            <p class="tiny muted" style="margin:6px 0 0">Schematic map · distances are approximate from a fixed demo location (no location access is used).</p>
          </div>
          <div class="stack">
            ${ms.map((m) => {
              const dirty = ZAD.db.containers.filter((c) => c.machineId === m.id && c.status === 'RETURNED_DIRTY').length;
              const clean = ZAD.cleanAt(m.id).length;
              return `<div class="card flat"><div class="row between"><b>${esc(m.area)}</b>${pill(m.status, m.status === 'ONLINE' ? 'Open' : 'Maintenance')}</div>
                <div class="small muted">${m.type === 'return' ? 'Return &amp; sanitisation station' : 'Container dispenser'} · ≈ ${distKm(m)} km</div>
                <div class="small" style="margin-top:4px">${m.type === 'return' ? `Space for ${Math.max(0, m.capacity - dirty)} more containers` : `${clean} clean containers ready`}${m.alert ? ` · <span style="color:var(--red)">${esc(m.alert)}</span>` : ''}</div>
                <a class="small" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.area + ', Doha, Qatar')}">Directions ↗</a></div>`;
            }).join('')}
            <div class="card tint"><h3>How to return</h3><ol class="small" style="margin:0;padding-left:18px"><li>Finish your meal (no need to wash it).</li><li>Scan the QR on the lid at the station.</li><li>Drop the container in the slot when it opens.</li><li>Get your refund and stamp instantly.</li></ol></div>
          </div>
        </div>
      </section></div>`;
    }
  };

  /* ---------- PROFILE ---------- */
  VIEWS.profile = {
    iface: 'customer', title: 'Profile', live: true,
    render() {
      const u = ZAD.currentUser();
      if (!u) return `<div class="wrap block center" style="padding:60px 0"><h2>You're browsing as a guest</h2><p class="muted">Sign in to see your orders, refunds and active containers.</p><a class="btn btn-primary" href="#/signin">Sign in</a><div style="margin-top:22px;text-align:left">${UI.langCard()}</div></div>`;
      const orders = ZAD.db.orders.filter((o) => o.userId === u.id).sort((a, b) => b.createdAt - a.createdAt);
      const active = [];
      orders.forEach((o) => o.containerIds.forEach((id) => { if (!o.returnedIds.includes(id) && !o.lostIds.includes(id) && o.status !== 'CANCELLED') active.push({ id, o }); }));
      const refunds = ZAD.db.refunds.filter((r) => r.userId === u.id).sort((a, b) => b.at - a.at);
      const a = ZAD.loyalty(u.id);
      return `<div class="wrap"><section class="block">
        <div class="row between"><div class="row"><span class="avatar" style="width:54px;height:54px;font-size:1.3rem">${esc(u.name[0])}</span><div><h2 style="margin:0">${esc(u.name)}</h2><div class="muted small">${esc(u.email || 'No email')} · member since ${UI.fmtDate(u.createdAt)}</div></div></div>
        <button class="btn btn-ghost btn-sm" data-act="signOut">Sign out</button></div>
        <div style="margin-top:14px">${UI.langCard()}</div>
        <div class="grid g4 kpi-row" style="margin-top:14px">
          <div class="kpi"><div class="lbl">Loyalty</div><div class="val">${a.stamps}/${ZAD.db.config.rewardAfter}</div><div class="sub"><a href="#/rewards">View stamps</a></div></div>
          <div class="kpi"><div class="lbl">Orders</div><div class="val">${orders.length}</div></div>
          <div class="kpi"><div class="lbl">Active containers</div><div class="val">${active.length}</div><div class="sub">${money(active.reduce((s, x) => s + x.o.depositPer, 0))} deposits held</div></div>
          <div class="kpi"><div class="lbl">Refunds received</div><div class="val">${money(refunds.reduce((s, r) => s + r.amount, 0))}</div></div>
        </div>
        <div class="grid g2" style="margin-top:16px;align-items:start">
          <div class="card"><h3>Active containers</h3>
            ${active.length ? active.map(({ id, o }) => `<div class="row between" style="padding:6px 0;gap:8px">${UI.barcode(id, { cls: 'sm' })}<span class="small muted" style="flex:1">${esc(o.code)}</span><button class="btn btn-sm btn-ghost" data-act="phoneSend" data-kind="returnContainer" data-id="${id}">Return</button></div>`).join('') : '<p class="small muted">No containers out right now.</p>'}
          </div>
          <div class="card"><h3>Notifications</h3>
            <div class="stack">
              <label class="check"><input type="checkbox" name="returnReminders" data-change="savePrefs" ${u.prefs && u.prefs.returnReminders ? 'checked' : ''}><span><b>Return reminders</b><br><span class="small muted">Nudge me if a container is still with me after 24 h</span></span></label>
              <label class="check"><input type="checkbox" name="rewards" data-change="savePrefs" ${u.prefs && u.prefs.rewards ? 'checked' : ''}><span><b>Reward updates</b><br><span class="small muted">Tell me when a free packaging use is ready</span></span></label>
              <label class="check"><input type="checkbox" name="offers" data-change="savePrefs" ${u.prefs && u.prefs.offers ? 'checked' : ''}><span><b>Partner offers</b><br><span class="small muted">Discounts from participating trucks</span></span></label>
            </div>
          </div>
        </div>
        <div class="card" style="margin-top:16px"><h3>Order history</h3>
          ${orders.length ? `<div class="table-wrap"><table><thead><tr><th>Order</th><th>Date</th><th>Truck</th><th>Status</th><th class="num">Paid</th><th class="num">Refunded</th></tr></thead><tbody>
          ${orders.map((o) => `<tr><td><a href="#/order/${o.id}" class="mono"><b>${o.code}</b></a></td><td>${fmtDateTime(o.createdAt)}</td><td>${esc(ZAD.truck(o.truckId).name)}</td><td>${pill(o.status)}</td><td class="num">${money(o.total)}</td><td class="num">${money(ZAD.db.refunds.filter((r) => r.orderId === o.id).reduce((s, r) => s + r.amount, 0))}</td></tr>`).join('')}
          </tbody></table></div>` : '<p class="muted small">No orders yet.</p>'}
        </div>
      </section></div>`;
    }
  };

  /* ---------- SIGN IN ---------- */
  VIEWS.signin = {
    iface: 'customer', title: 'Sign in',
    render(r) {
      const next = r.query.get('next') || '#/rewards';
      const customers = ZAD.db.users.filter((u) => u.role === 'customer');
      const cur = ZAD.currentUser();
      return `<div class="wrap"><section class="block" style="max-width:760px;margin:0 auto">
        <h2>Sign in</h2>
        <p class="muted">Accounts are optional — you can order and get deposits back as a guest. An account keeps your loyalty stamps in sync across the website, app and machines.</p>
        <div class="notice sim" style="margin-bottom:16px">${icon.info}<span>Prototype: no passwords. Pick a demo account or create one with just a name.</span></div>
        <div class="grid g2">
          ${customers.map((u) => { const a = ZAD.loyalty(u.id); return `<button class="card flat" style="text-align:left;cursor:pointer;font:inherit;${cur && cur.id === u.id ? 'border-color:var(--forest)' : ''}" data-act="signInAs" data-id="${u.id}" data-next="${esc(next)}">
            <div class="row"><span class="avatar">${esc(u.name[0])}</span><div style="flex:1"><b>${esc(u.name)}</b><div class="small muted">${a.stamps}/${ZAD.db.config.rewardAfter} stamps · ${a.lifetimeCycles} cycles</div></div>${cur && cur.id === u.id ? pill('ok', 'Signed in') : icon.arrowR.replace('<svg', '<svg style="width:20px"')}</div></button>`; }).join('')}
        </div>
        <div class="card" style="margin-top:18px"><h3>Create an account</h3>
          <form data-submit="createAccount" class="grid g2" style="align-items:end">
            <label class="field"><span>Name</span><input type="text" name="name" required minlength="2" placeholder="Your name" autocomplete="off"></label>
            <label class="field"><span>Email (optional)</span><input type="email" name="email" placeholder="name@example.com" autocomplete="off"></label>
            <button class="btn btn-primary" type="submit">Create account</button>
          </form>
        </div>
        <div class="row" style="margin-top:16px"><a class="btn btn-ghost" href="#/trucks">Continue as guest</a>${cur ? '<button class="btn btn-ghost" data-act="signOut">Sign out</button>' : ''}</div>
      </section></div>`;
    }
  };
})();
