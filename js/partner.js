/* Zad Business — the phone app for partners: food trucks see their food inside every machine
 * (what sold, what is left, what needs a refill) and any business can book the station ad screen. */
(function () {
  'use strict';
  const { esc, icon, money } = UI;
  const VIEWS = (window.VIEWS = window.VIEWS || {});
  const KEY = 'zad_partner';
  const partnerId = () => { try { const id = localStorage.getItem(KEY); return id && ZAD.truck(id) ? id : 'T-DUNE'; } catch (e) { return 'T-DUNE'; } };
  const setPartner = (id) => { try { localStorage.setItem(KEY, id); } catch (e) { /* ignore */ } };
  const today = () => ZAD.startOfDay(Date.now());
  const AD = { step: 'form', plan: 'week', business: '', message: '', phone: '', machineId: 'M1-KAT', last: null };

  function bar(qty, cap) {
    const p = cap ? Math.round((qty / cap) * 100) : 0;
    const cls = qty === 0 ? 'out' : p <= 25 ? 'low' : '';
    return `<div class="bz-bar ${cls}"><i style="width:${Math.max(p, qty ? 4 : 0)}%"></i></div>`;
  }

  /* ---------- MACHINES: stock & refills ---------- */
  VIEWS.biz = {
    iface: 'partner', title: 'Zad Business', live: true,
    render() {
      const t = ZAD.truck(partnerId());
      const view = ZAD.partnerView(t.id, today());
      const sold = view.reduce((n, v) => n + v.rows.reduce((a, r) => a + r.sold, 0), 0);
      const rev = view.reduce((n, v) => n + v.revenue, 0);
      const out = view.reduce((n, v) => n + v.out, 0);
      const low = view.reduce((n, v) => n + v.low, 0);
      return `<div class="wrap"><section class="block stack" style="padding-top:14px">
        <div class="bz-hello"><span class="bz-av" style="background:${esc(t.color || '#EEE')}">${esc(t.emoji)}</span><div style="flex:1"><div class="tiny muted">Partner</div><b>${esc(t.name)}</b></div>
          <select class="bz-switch" data-change="bizSwitch" aria-label="Switch partner">${ZAD.db.trucks.map((x) => `<option value="${x.id}" ${x.id === t.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
        <div class="bz-kpis"><div><b>${sold}</b><span>sold today</span></div><div><b>${money(rev)}</b><span>food sales today</span></div><div class="${out ? 'bad' : low ? 'warn' : ''}"><b>${out + low}</b><span>${out ? `${out} sold out` : 'running low'}</span></div></div>
        ${out || low ? `<div class="notice warn">${icon.alert}<span>${out ? `${out} dish${out > 1 ? 'es are' : ' is'} sold out` : `${low} dish${low > 1 ? 'es are' : ' is'} running low`} — bring fresh food and refill.</span></div>` : ''}
        ${view.map((v) => `<div class="card bz-mc">
          <div class="row between"><div><b>${esc(v.machine.short)}</b><div class="tiny muted">${esc(v.machine.area)} · ${v.machine.status === 'ONLINE' ? '🟢 online' : '🟠 ' + esc(v.machine.status)}</div></div>
            <button class="btn btn-sm btn-primary" data-act="bizRefillAll" data-m="${v.machine.id}">${icon.truck} Refill all</button></div>
          <div class="bz-rows">${v.rows.map((r) => `<div class="bz-row">
            <span class="em">${esc(r.item.emoji)}</span>
            <div class="nm"><b>${esc(r.item.name)}</b><span class="tiny muted">${r.sold} sold today${r.qty === 0 ? ' · <b class="t-bad">sold out</b>' : ''}</span>${bar(r.qty, r.cap)}</div>
            <div class="ct"><b>${r.qty}</b><span>/ ${r.cap}</span></div>
            ${r.qty < r.cap ? `<button class="icon-btn" data-act="bizRefill" data-m="${v.machine.id}" data-id="${r.item.id}" title="Refill">${icon.plus}</button>` : `<span class="icon-btn ok">${icon.check}</span>`}
          </div>`).join('')}</div>
        </div>`).join('') || '<div class="card tint center small">Your food is not in any machine yet.</div>'}
        <p class="tiny muted center">${UI.simTag('Simulated')} Stock goes down live with every order at the machine.</p>
      </section></div>`;
    }
  };

  /* ---------- SALES ---------- */
  VIEWS['biz-sales'] = {
    iface: 'partner', title: 'Sales', live: true,
    render() {
      const t = ZAD.truck(partnerId());
      const orders = ZAD.db.orders.filter((o) => o.truckId === t.id && o.status !== 'CANCELLED');
      const days = Array.from({ length: 7 }, (_, i) => { const s = today() - (6 - i) * 864e5; const os = orders.filter((o) => o.createdAt >= s && o.createdAt < s + 864e5); return { s, n: os.length, v: os.reduce((a, o) => a + o.mealSubtotal, 0) }; });
      const max = Math.max(1, ...days.map((d) => d.v));
      const byItem = {};
      orders.forEach((o) => o.lines.forEach((l) => { byItem[l.menuItemId] = byItem[l.menuItemId] || { name: l.name, emoji: l.emoji, qty: 0, v: 0 }; byItem[l.menuItemId].qty += l.qty; byItem[l.menuItemId].v += l.qty * l.price; }));
      const top = Object.values(byItem).sort((a, b) => b.qty - a.qty).slice(0, 5);
      const week = days.reduce((a, d) => a + d.v, 0);
      return `<div class="wrap"><section class="block stack" style="padding-top:14px">
        <h2 style="margin:0">Sales · ${esc(t.name)}</h2>
        <div class="card"><div class="row between"><span class="small muted">Last 7 days</span><b>${money(week)}</b></div>
          <div class="bz-chart">${days.map((d) => `<div><i style="height:${Math.round((d.v / max) * 100)}%"></i><span>${new Date(d.s).toLocaleDateString('en', { weekday: 'narrow' })}</span></div>`).join('')}</div></div>
        <div class="card"><b>Top dishes</b>${top.map((x) => `<div class="row between small" style="margin-top:8px"><span>${esc(x.emoji)} ${esc(x.name)}</span><span><b>${x.qty}</b> · ${money(x.v)}</span></div>`).join('') || '<p class="small muted">No sales yet.</p>'}</div>
        <div class="card"><b>Latest orders</b>${orders.slice(-5).reverse().map((o) => `<div class="row between small" style="margin-top:8px"><span class="mono">${o.code}</span><span>${o.lines.map((l) => esc(l.emoji)).join('')} ${money(o.mealSubtotal)}</span><span class="muted">${ZAD.timeAgo(o.createdAt)}</span></div>`).join('')}</div>
      </section></div>`;
    }
  };

  /* ---------- ADVERTISE: book the station screen from the phone ---------- */
  VIEWS['biz-ads'] = {
    iface: 'partner', title: 'Advertise', live: true,
    render() {
      const t = ZAD.truck(partnerId());
      const P = ZAD.AD_PLANS;
      const stations = ZAD.db.machines.filter((m) => m.type === 'dispenser');
      const mine = ZAD.activeAds().filter((a) => a.ownerId === t.id);
      if (!AD.business) AD.business = t.name;
      const preview = `<div class="ad-screen preview"><span class="ad-badge">AD</span><div class="ad-slide on" style="background:linear-gradient(120deg,#7A5A12,#C99A2E)"><span class="ad-ic">📣</span><div><b>${esc(AD.business || 'Your business')}</b><span>${esc(AD.message || 'Your message on the station screen')}</span></div></div></div>`;
      let body;
      if (AD.step === 'live') {
        body = `<div class="card center stack"><div class="success-burst">${icon.check}</div><h3 style="margin:0">Your ad is live!</h3><p class="small muted" style="margin:0">It is showing now on the ${esc(ZAD.machine(AD.machineId).short)} screen.</p>${preview}<button class="btn btn-primary" data-act="bizAdNew">Book another</button></div>`;
      } else if (AD.step === 'pay') {
        body = `<div class="card stack"><b>Check & pay</b>${preview}
          <div class="summary-line"><span>${P[AD.plan].label} · ${esc(ZAD.machine(AD.machineId).short)}</span><b>${money(P[AD.plan].price)}</b></div>
          <div class="summary-line small muted"><span>Contact</span><span dir="ltr">+974 ${esc(AD.phone)}</span></div>
          <button class="btn btn-primary btn-block" data-act="bizAdPay">${icon.nfc} Pay ${money(P[AD.plan].price)}</button>
          <button class="btn btn-ghost btn-block" data-act="bizAdBack">${icon.arrowL} Edit</button>
          <p class="tiny muted center" style="margin:0">${UI.simTag('Simulated payment')}</p></div>`;
      } else {
        body = `<form class="card stack" data-submit="bizAdForm" style="gap:10px">
          <b>Book the station ad screen</b>
          <p class="small muted" style="margin:0">Any café, shop or truck can advertise on the screen above the Zad touchscreen.</p>
          <div class="ad-plans">${Object.entries(P).map(([k, p]) => `<label class="${AD.plan === k ? 'on' : ''}"><input type="radio" name="plan" value="${k}" ${AD.plan === k ? 'checked' : ''}><b>${p.label}</b><span>${money(p.price)}</span></label>`).join('')}</div>
          <label class="fld"><span>Station</span><select name="machineId">${stations.map((m) => `<option value="${m.id}" ${m.id === AD.machineId ? 'selected' : ''}>${esc(m.short)} · ${esc(m.area)}</option>`).join('')}</select></label>
          <label class="fld"><span>Business name</span><input name="business" maxlength="28" value="${esc(AD.business)}"></label>
          <label class="fld"><span>Ad message</span><input name="message" maxlength="60" value="${esc(AD.message)}" placeholder="e.g. 20% off today only"></label>
          <label class="fld"><span>Contact number</span><input name="phone" inputmode="numeric" maxlength="9" value="${esc(AD.phone)}" placeholder="5XXX XXXX" dir="ltr"></label>
          <button class="btn btn-primary btn-block" type="submit">Continue ${icon.arrowR}</button>
        </form>`;
      }
      return `<div class="wrap"><section class="block stack" style="padding-top:14px">
        <h2 style="margin:0">Advertise</h2>${body}
        <form class="card stack" data-submit="bizSms" style="gap:8px">
          <b>📱 Text an offer to Zad customers</b>
          <p class="small muted" style="margin:0">Customers save stamps on their mobile number — no app. Your offer reaches ${ZAD.db.users.filter((u) => u.role === 'customer' && u.phone).length} numbers by SMS.</p>
          <input name="msg" maxlength="90" placeholder="e.g. 2 burgers for QAR 40 this weekend" required>
          <button class="btn btn-primary btn-block" type="submit">Send SMS offer</button>
        </form>
        ${mine.length ? `<div class="card"><b>Your live ads</b>${mine.map((a) => `<div class="row between small" style="margin-top:8px"><span>📣 ${esc(a.message)}</span><span class="muted">${Math.max(1, Math.ceil((a.endsAt - Date.now()) / 864e5))} d left</span></div>`).join('')}</div>` : ''}
      </section></div>`;
    }
  };

  UI.act({
    bizSms(data, form) {
      const t = ZAD.truck(partnerId()); const msg = String((data && data.msg) || '').trim();
      if (msg.length < 3) throw new Error('Write the offer first');
      const n = ZAD.sendPromo(`${t.name} on Zad: ${msg}`, `${t.name} في زاد: ${msg}`);
      form.reset(); const L = window.PHONE_I18N; const done = `Offer sent to ${n} customers by SMS`; UI.toast(L && L.get() === 'ar' ? L.tr(done) : done, 'ok');
    }
  });

  /* ---------- SETTINGS: language and which business uses the phone ---------- */
  VIEWS['biz-settings'] = {
    iface: 'partner', title: 'Settings',
    render() {
      const t = ZAD.truck(partnerId());
      return `<div class="wrap"><section class="block stack" style="padding-top:14px">
        <h2 style="margin:0">Settings</h2>
        ${UI.langCard()}
        <div class="card stack" style="gap:8px"><b>Business account</b><span class="small muted">Which partner is using this phone.</span>
          <select class="bz-switch" style="max-width:none;width:100%;padding:10px" data-change="bizSwitch" aria-label="Business">${ZAD.db.trucks.map((x) => `<option value="${x.id}" ${x.id === t.id ? 'selected' : ''}>${esc(x.emoji)} ${esc(x.name)}</option>`).join('')}</select></div>
        <div class="card small muted"><b style="color:var(--ink)">About</b><div>Zad prototype · payments, refunds and machines are simulated.</div></div>
      </section></div>`;
    }
  };

  UI.act({
    bizRefill(el) { const n = ZAD.restock(el.dataset.m, el.dataset.id); UI.toast(`Refilled +${n}`); },
    bizRefillAll(el) { const n = ZAD.restockTruck(partnerId(), el.dataset.m); UI.toast(n ? `Machine refilled · +${n} meals` : 'Already full'); },
    bizAdForm(d) {
      const phone = ZAD.normPhone(d.phone);
      if (String(d.business || '').trim().length < 2) throw new Error('Enter your business name');
      if (String(d.message || '').trim().length < 4) throw new Error('Write a short ad message');
      if (phone.length !== 8) throw new Error('Contact number must be 8 digits');
      Object.assign(AD, { plan: d.plan || 'week', machineId: d.machineId, business: String(d.business).trim(), message: String(d.message).trim(), phone, step: 'pay' });
      APP.rerender();
    },
    bizAdBack() { AD.step = 'form'; APP.rerender(); },
    bizAdPay() { AD.last = ZAD.addAd({ business: AD.business, message: AD.message, phone: AD.phone, plan: AD.plan, machineId: AD.machineId, ownerId: partnerId() }); AD.step = 'live'; APP.rerender(); },
    bizAdNew() { Object.assign(AD, { step: 'form', message: '' }); APP.rerender(); }
  });
  document.addEventListener('change', (e) => {
    if (e.target && e.target.dataset && e.target.dataset.change === 'bizSwitch') { setPartner(e.target.value); AD.business = ''; APP.rerender(); }
  });

  /* ---------- push alerts when the partner's food runs low ---------- */
  function snap() { const v = ZAD.partnerView(partnerId(), today()); const m = {}; v.forEach((x) => x.rows.forEach((r) => { m[x.machine.id + '|' + r.item.id] = r; })); return m; }
  function push(title, body, hl) {
    document.querySelectorAll('.push').forEach((p) => p.remove());
    const el = document.createElement('div');
    el.className = 'push' + (hl ? ' hl' : '');
    el.innerHTML = `<div class="push-icon">${UI.leafMark(22, '#fff')}</div><div><div class="push-app">ZAD BUSINESS · now</div><b>${esc(title)}</b><div>${esc(body)}</div></div>`;
    if (window.PHONE_I18N) PHONE_I18N.translate(el);
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('out'), 4300);
    setTimeout(() => el.remove(), 4800);
  }
  window.BIZ = {
    init() {
      let prev = snap(); let who = partnerId();
      ZAD.on(() => setTimeout(() => {
        const cur = snap();
        if (who === partnerId()) {
          Object.entries(cur).forEach(([k, r]) => {
            const b = prev[k];
            if (!b || r.qty >= b.qty) return;
            const mc = ZAD.machine(k.split('|')[0]);
            if (r.qty === 0) push(`${r.item.name} sold out`, `${mc.short} is empty — bring fresh food to refill.`, true);
            else if (r.qty <= Math.ceil(r.cap * 0.25)) push(`${r.item.name} running low`, `Only ${r.qty} left in ${mc.short}.`, true);
            else push(`Sold ${b.qty - r.qty} × ${r.item.name}`, `${mc.short} · ${r.qty} left`);
          });
        }
        prev = cur; who = partnerId();
      }, 30));
      window.addEventListener('message', (e) => {
        if (e.origin !== location.origin || e.source !== window.parent) return;
        const d = e.data;
        if (d && d.zad === 'nav' && typeof d.hash === 'string' && /^#\/[\w/-]*$/.test(d.hash)) APP.go(d.hash);
      });
    }
  };
})();
