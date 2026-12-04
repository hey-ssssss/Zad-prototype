/* Food truck operator dashboard and Zad administration dashboard. */
(function () {
  'use strict';
  const { esc, money, icon, pill, simTag, fmtTime, fmtDateTime, fmtDate, pct } = UI;
  const VIEWS = (window.VIEWS = window.VIEWS || {});

  const STATUS_COLORS = {
    CLEAN_AVAILABLE: '#6E9B5A', RESERVED: '#8B7CC2', DISPENSED: '#3E9C7D', IN_USE: '#D9A33B', RETURNED_DIRTY: '#A57A50',
    WASHING: '#4B8DB0', SANITISING: '#2B6A88', DRYING: '#79AFC9', INSPECTION: '#1E4F66', DAMAGED: '#B4412F', LOST: '#7A2A1D', OUT_OF_SERVICE: '#9A9C94'
  };

  /* ================================================================
   * FOOD TRUCK DASHBOARD
   * ================================================================ */
  let truckId = null;
  try { truckId = localStorage.getItem('zad_truck_dash'); } catch (e) { /* ignore */ }

  UI.act({
    pickTruck(el) { truckId = el.value; try { localStorage.setItem('zad_truck_dash', truckId); } catch (e) { /* ignore */ } APP.go(`#/truck-dash/${truckId}`); },
    orderStatus(el) {
      const o = ZAD.setOrderStatus(el.dataset.id, el.dataset.to);
      UI.toast(`${o.code} → ${el.dataset.to === 'READY' ? 'Ready for collection' : el.dataset.to}`);
    },
    requestContainers(data) { ZAD.requestContainers(truckId, data.n); UI.toast('Request sent to Zad operations'); }
  });

  function ticket(o) {
    const next = { PENDING: ['ACCEPTED', 'Accept'], ACCEPTED: ['PREPARING', 'Start preparing'], PREPARING: ['READY', 'Mark ready'], READY: ['COMPLETED', 'Collected'] }[o.status];
    const needsDispense = o.containerCount > 0 && !o.dispensedAt;
    const isNew = Date.now() - o.createdAt < 120000 && o.status === 'PENDING';
    return `<div class="ticket ${isNew ? 'new' : ''}">
      <div class="row between"><b class="mono">${o.code}</b><span class="tiny muted">${fmtTime(o.createdAt)}</span></div>
      <div class="lines">${o.lines.map((l) => `${l.qty} × ${esc(l.emoji)} ${esc(l.name)}`).join('<br>')}</div>
      <div class="tiny muted">${o.userId ? esc(ZAD.user(o.userId).name) : 'Guest'} · ${o.channel === 'kiosk' ? 'Kiosk' : 'Web'}</div>
      ${o.containerCount ? `<div class="tiny" style="margin:6px 0">${needsDispense ? `<span style="color:var(--amber);font-weight:700">⏳ Waiting for ${o.containerCount} container(s) from ${esc(ZAD.machine(o.dispenserId).short)}</span> <a href="#/m1/scan/${o.code}">scan at M1</a>` : `<span style="color:var(--forest);font-weight:700">✓ ${o.containerIds.join(', ')}</span>`}</div>` : '<div class="tiny muted">Single-use packaging</div>'}
      <div class="row" style="gap:6px;margin-top:6px">
        ${next ? `<button class="btn btn-sm btn-primary" data-act="orderStatus" data-id="${o.id}" data-to="${next[0]}" ${next[0] === 'READY' && needsDispense ? 'disabled title="Dispense containers first"' : ''}>${next[1]}</button>` : ''}
        ${['PENDING', 'ACCEPTED'].includes(o.status) ? `<button class="btn btn-sm btn-danger" data-act="orderStatus" data-id="${o.id}" data-to="CANCELLED">Cancel</button>` : ''}
      </div>
    </div>`;
  }

  VIEWS['truck-dash'] = {
    iface: 'ops', title: 'Food truck dashboard',
    enter(r) { if (r.params[0] && ZAD.truck(r.params[0])) { truckId = r.params[0]; try { localStorage.setItem('zad_truck_dash', truckId); } catch (e) { /* ignore */ } } },
    render() {
      if (!truckId || !ZAD.truck(truckId)) truckId = ZAD.db.trucks[0].id;
      const s = ZAD.truckStats(truckId);
      const t = s.truck;
      const cfg = ZAD.db.config;
      const orders = ZAD.db.orders.filter((o) => o.truckId === t.id);
      const lanes = ['PENDING', 'ACCEPTED', 'PREPARING', 'READY'];
      const today = ZAD.startOfDay();
      const doneToday = orders.filter((o) => ['COMPLETED', 'CANCELLED'].includes(o.status) && o.createdAt >= today).sort((a, b) => b.createdAt - a.createdAt);
      const usage = s.plan ? s.usedThisMonth / s.plan.included : 0;
      const requests = ZAD.db.requests.filter((r) => r.truckId === t.id).slice(-3).reverse();
      return `
      <div class="ops-head"><div class="wrap">
        <span style="font-size:34px">${esc(t.emoji)}</span>
        <div><div class="tiny muted">Food truck dashboard</div><h2 style="margin:0">${esc(t.name)}</h2></div>
        <select data-change="pickTruck" style="width:auto;margin-left:auto" aria-label="Choose truck">${ZAD.db.trucks.map((x) => `<option value="${x.id}" ${x.id === t.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
      </div></div>
      <div class="wrap"><section class="block stack">
        <div class="grid g4">
          <div class="kpi"><div class="lbl">Orders today</div><div class="val">${s.todayOrders}</div><div class="sub">${money(s.todaySales)} meal sales</div></div>
          <div class="kpi"><div class="lbl">This month</div><div class="val">${s.monthOrders}</div><div class="sub">${money(s.monthSales)} meal sales</div></div>
          <div class="kpi"><div class="lbl">Clean containers at ${esc(ZAD.machine(t.dispenserId).short)}</div><div class="val">${s.clean}</div><div class="sub">shared dispenser</div></div>
          <div class="kpi hl"><div class="lbl">Containers reused</div><div class="val">${s.reuses}</div><div class="sub">≈ ${(s.reuses * cfg.gramsPerSingleUse / 1000).toFixed(2)} kg single-use avoided*</div></div>
        </div>

        <div class="card">
          <div class="card-head"><h3>${icon.clock} Live orders</h3><span class="small muted">Updates automatically from the website and Machine 1</span></div>
          <div class="board">${lanes.map((l) => { const list = orders.filter((o) => o.status === l).sort((a, b) => a.createdAt - b.createdAt); return `<div class="lane"><h4><span>${l === 'READY' ? 'Ready for collection' : l.toLowerCase()}</span><span>${list.length}</span></h4>${list.map(ticket).join('') || '<div class="tiny muted" style="padding:4px">Nothing here</div>'}</div>`; }).join('')}</div>
        </div>

        <div class="grid g3" style="align-items:start">
          <div class="card">
            <h3>Subscription</h3>
            ${s.sub ? `<div class="row between"><b style="font-size:1.3rem">${esc(s.sub.plan)}</b><span>${money(s.plan.price)}/month</span></div>
            <div class="small muted" style="margin:4px 0 10px">Includes container supply, collection, cleaning, sanitisation, maintenance and reporting.</div>
            <div class="bar"><i style="width:${Math.min(100, usage * 100)}%;${usage > 0.9 ? 'background:var(--amber)' : ''}"></i></div>
            <div class="row between small" style="margin-top:6px"><span>${s.usedThisMonth} of ${s.plan.included.toLocaleString()} uses this month</span><span>${pct(usage)}</span></div>` : '<p class="muted">No subscription.</p>'}
          </div>
          <div class="card">
            <h3>Packaging cost comparison</h3>
            <div class="summary-line small"><span>Containers used this month</span><b>${s.monthContainers}</b></div>
            <div class="summary-line small"><span>Single-use equivalent (@ ${money(cfg.singleUseCost)})</span><b>${money(s.singleUseCostMonth)}</b></div>
            <div class="summary-line small"><span>Zad subscription</span><b>${s.plan ? money(s.plan.price) : '—'}</b></div>
            <p class="tiny muted" style="margin:8px 0 0">Customers pay the ${money(cfg.packagingFee)} packaging fee, so the truck's packaging cost is the subscription. Single-use cost is an assumption for comparison.</p>
          </div>
          <div class="card">
            <h3>Request clean containers</h3>
            <form data-submit="requestContainers" class="row" style="flex-wrap:nowrap"><input type="number" name="n" min="1" max="200" value="20" style="width:90px"><button class="btn btn-primary" type="submit">Request</button></form>
            <div class="stack small" style="margin-top:10px">${requests.map((r) => `<div class="row between"><span>${r.n} containers · ${fmtDate(r.at)}</span>${pill(r.status === 'OPEN' ? 'PENDING' : 'COMPLETED', r.status === 'OPEN' ? 'Open' : `Fulfilled (${r.moved})`)}</div>`).join('') || '<span class="muted">No requests yet.</span>'}</div>
          </div>
        </div>

        <div class="card">
          <h3>Completed today</h3>
          ${doneToday.length ? `<div class="table-wrap"><table><thead><tr><th>Order</th><th>Time</th><th>Items</th><th>Containers</th><th>Status</th><th class="num">Meal sales</th></tr></thead><tbody>
          ${doneToday.map((o) => `<tr><td class="mono"><b>${o.code}</b></td><td>${fmtTime(o.createdAt)}</td><td>${o.lines.map((l) => `${l.qty}× ${esc(l.name)}`).join(', ')}</td><td>${o.containerCount} ${o.returnedIds.length ? `<span class="tiny muted">(${o.returnedIds.length} back)</span>` : ''}</td><td>${pill(o.status)}</td><td class="num">${money(o.mealSubtotal)}</td></tr>`).join('')}
          </tbody></table></div>` : '<p class="small muted">No completed orders yet today.</p>'}
          <p class="tiny muted" style="margin-top:8px">*Environmental figures are estimates.</p>
        </div>
      </section></div>`;
    }
  };

  /* ================================================================
   * ADMIN DASHBOARD
   * ================================================================ */
  let tab = 'overview';
  let cFilter = '';
  let menuTruck = null;

  UI.act({
    adminTab(el) { tab = el.dataset.tab; APP.rerender(); },
    cleanAll() { const n = ZAD.cleanAllDirty(); UI.toast(n ? `${n} container(s) cleaned, inspected and redistributed (simulated)` : 'No containers waiting for cleaning'); },
    containerFilter(el) { cFilter = el.value; APP.rerender(); },
    setContainer(el) { ZAD.setContainerStatus(el.dataset.id, el.dataset.to); UI.toast(`${el.dataset.id} → ${el.dataset.to.replace(/_/g, ' ')}`); },
    registerContainers(data) { const ids = ZAD.registerContainers(data.n, data.type); UI.toast(`Registered ${ids.length} container(s) — run a cleaning cycle before first use`); },
    toggleMachine(el) { ZAD.toggleMachine(el.dataset.id); },
    saveConfig(data) { ZAD.updateConfig(data); UI.toast('Settings saved — new orders use the new values'); },
    addTruck(data, form) { const t = ZAD.addTruck(data); form.reset(); menuTruck = t.id; UI.toast(`${t.name} added`); },
    addMenuItem(data, form) { ZAD.addMenuItem(Object.assign({}, data, { truckId: menuTruck, needsContainer: data.needsContainer === 'on' })); form.reset(); UI.toast('Menu item added'); },
    menuTruck(el) { menuTruck = el.value; APP.rerender(); },
    toggleMenu(el) { ZAD.toggleMenuItem(el.dataset.id); },
    setPlan(el) { ZAD.setPlan(el.dataset.truck, el.value); UI.toast('Plan updated'); },
    fulfil(el) { const n = ZAD.fulfilRequest(el.dataset.id); UI.toast(`Moved ${n} clean container(s)`); },
    exportCsv(el) {
      const db = ZAD.db; const kind = el.dataset.kind;
      let rows;
      if (kind === 'orders') rows = [['code', 'created', 'truck', 'customer', 'status', 'meals_qar', 'packaging_qar', 'total_qar', 'containers', 'returned', 'payment']].concat(db.orders.map((o) => [o.code, new Date(o.createdAt).toISOString(), ZAD.truck(o.truckId).name, o.userId ? ZAD.user(o.userId).name : 'Guest', o.status, o.mealSubtotal, o.packagingFee, o.total, o.containerIds.join(' '), o.returnedIds.join(' '), o.paymentMethod]));
      else if (kind === 'containers') rows = [['id', 'type', 'status', 'cycles', 'location', 'last_cleaned', 'order']].concat(db.containers.map((c) => [c.id, c.type, c.status, c.cycles, c.location, c.lastCleaned ? new Date(c.lastCleaned).toISOString() : '', c.orderId ? ZAD.order(c.orderId).code : '']));
      else rows = [['id', 'at', 'order', 'container', 'customer', 'kind', 'amount_qar', 'station']].concat(db.refunds.map((r) => [r.id, new Date(r.at).toISOString(), (ZAD.order(r.orderId) || {}).code, r.containerId || '', r.userId ? ZAD.user(r.userId).name : 'Guest', r.kind, r.amount, r.machineId || '']));
      UI.download(`zad-${kind}-${new Date().toISOString().slice(0, 10)}.csv`, UI.csv(rows));
    },
    resetDemo() {
      UI.modal(`<h3>Reset demo data?</h3><p class="muted">This replaces every order, refund, container and log in this browser with fresh demo data. Use it before a presentation.</p><div class="row" style="justify-content:flex-end"><button class="btn btn-ghost" data-act="closeModal">Cancel</button><button class="btn btn-danger" data-act="confirmReset">Reset</button></div>`);
    },
    confirmReset() { UI.closeModal(); ZAD.reset(); try { localStorage.removeItem('zad_cart_v3'); } catch (e) { /* ignore */ } UI.toast('Demo data reset'); APP.go('#/'); }
  });

  function kpi(lbl, val, sub, hl) { return `<div class="kpi ${hl ? 'hl' : ''}"><div class="lbl">${lbl}</div><div class="val">${val}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`; }

  function lifecycleBar(by, total) {
    const order = ['CLEAN_AVAILABLE', 'RESERVED', 'DISPENSED', 'IN_USE', 'RETURNED_DIRTY', 'WASHING', 'SANITISING', 'DRYING', 'INSPECTION', 'DAMAGED', 'LOST', 'OUT_OF_SERVICE'];
    return `<div class="lifebar">${order.filter((s) => by[s]).map((s) => `<div style="flex:${by[s]};background:${STATUS_COLORS[s]}" title="${s}: ${by[s]}"></div>`).join('')}</div>
      <div class="legend">${order.filter((s) => by[s]).map((s) => `<span><i style="background:${STATUS_COLORS[s]}"></i>${s.replace(/_/g, ' ').toLowerCase()} <b>${by[s]}</b></span>`).join('')}</div>
      <div class="tiny muted" style="margin-top:6px">${total} containers registered</div>`;
  }

  function chart(days) {
    const max = Math.max(1, ...days.map((d) => Math.max(d.orders, d.returns)));
    return `<div class="chart">${days.map((d) => `<div class="col"><div class="bars"><i style="height:${(d.orders / max) * 100}%;background:var(--sage-2)" title="${d.orders} orders"></i><i style="height:${(d.returns / max) * 100}%;background:var(--forest)" title="${d.returns} returns"></i></div><span>${new Date(d.day).getDate()}</span></div>`).join('')}</div>
      <div class="legend"><span><i style="background:var(--sage-2)"></i>Orders</span><span><i style="background:var(--forest)"></i>Returns</span></div>`;
  }

  function overview() {
    const s = ZAD.stats();
    const db = ZAD.db;
    const cfg = db.config;
    const machinesActive = db.machines.filter((m) => m.status === 'ONLINE').length;
    const alerts = [];
    db.machines.forEach((m) => {
      if (m.status !== 'ONLINE') alerts.push(['err', `${m.short}: ${m.alert || 'maintenance'}`]);
      if (m.type === 'dispenser' && m.status === 'ONLINE') { const n = ZAD.cleanAt(m.id).length; if (n < 10) alerts.push(['warn', `${m.short} is low on clean containers (${n} left)`]); }
      if (m.type === 'return') { const d = db.containers.filter((c) => c.machineId === m.id && c.status === 'RETURNED_DIRTY').length; if (d >= m.capacity * 0.8) alerts.push(['warn', `${m.short} dirty compartment almost full (${d}/${m.capacity})`]); }
    });
    if (s.byStatus.RETURNED_DIRTY) alerts.push(['info', `${s.byStatus.RETURNED_DIRTY} container(s) waiting for cleaning`]);
    db.requests.filter((r) => r.status === 'OPEN').forEach((r) => alerts.push(['info', `${ZAD.truck(r.truckId).name} requested ${r.n} containers`]));
    if (s.byStatus.DAMAGED) alerts.push(['warn', `${s.byStatus.DAMAGED} damaged container(s) need replacement`]);
    const targets = [
      ['Container return rate', pct(s.returnRate), '95%', s.returnRate != null && s.returnRate >= 0.95],
      ['Reusable packaging adoption', pct(s.adoption), '70%', s.adoption != null && s.adoption >= 0.7],
      ['Duplicate refunds', String(s.duplicateRefunds), '0', s.duplicateRefunds === 0],
      ['Cleaning verified before redistribution', '100%', '100%', true]
    ];
    return `
      <div class="grid g4">
        ${kpi('Customers', s.customers, `${s.guestOrders} guest orders`)}
        ${kpi('Food trucks', db.trucks.filter((t) => t.active).length, `${money(s.subscriptionRevenue)}/mo subscriptions`)}
        ${kpi('Active machines', `${machinesActive}/${db.machines.length}`, `${db.machines.filter((m) => m.type === 'dispenser').length} dispensers · ${db.machines.filter((m) => m.type === 'return').length} return`)}
        ${kpi('Return rate', pct(s.returnRate), `${s.returns} returned · ${s.byStatus.LOST} lost`, true)}
      </div>
      <div class="grid g4">
        ${kpi('Total containers', s.totalContainers)}
        ${kpi('Clean &amp; available', s.byStatus.CLEAN_AVAILABLE)}
        ${kpi('In use / dispensed', s.inUse, `${s.byStatus.RESERVED} reserved`)}
        ${kpi('Returned / cleaning', s.cleaning, `${s.byStatus.DAMAGED + s.byStatus.LOST} damaged or missing`)}
      </div>
      <div class="grid g2" style="align-items:start">
        <div class="card"><div class="card-head"><h3>Container lifecycle</h3><button class="btn btn-sm btn-primary" data-act="cleanAll">${icon.drop} Run cleaning cycle</button></div>${lifecycleBar(s.byStatus, s.totalContainers)}</div>
        <div class="card"><h3>Orders &amp; returns · last 14 days</h3>${chart(s.days)}</div>
      </div>
      <div class="grid g4">
        ${kpi('Net service revenue', money(s.netService), `${money(s.grossService)} fees − ${money(s.rewardCost)} rewards`)}
        ${kpi('Deposit liability', money(s.liability), `${s.outstanding} container(s) out`)}
        ${kpi('Refunds issued', money(s.refundsIssued), `${s.returns} returns`)}
        ${kpi('Rewards redeemed', s.rewards, `${money(s.rewardCost)} reward cost`)}
      </div>
      <div class="grid g2" style="align-items:start">
        <div class="card"><h3>${icon.alert} Alerts</h3>
          ${alerts.length ? alerts.map(([k, m]) => `<div class="notice ${k}" style="margin-bottom:8px">${k === 'err' ? icon.alert : icon.info}<span>${esc(m)}</span></div>`).join('') : '<p class="small muted">All clear.</p>'}
        </div>
        <div class="card"><h3>Pilot KPIs</h3>
          <div class="table-wrap"><table><thead><tr><th>KPI</th><th class="num">Now</th><th class="num">Target</th><th></th></tr></thead><tbody>
          ${targets.map(([k, v, tgt, ok]) => `<tr><td>${k}</td><td class="num"><b>${v}</b></td><td class="num">${tgt}</td><td>${ok ? pill('ok', 'On track') : pill('IN_USE', 'Below')}</td></tr>`).join('')}
          </tbody></table></div>
          <p class="tiny muted" style="margin-top:8px">Targets are pilot goals, not achieved results. Figures come from demo data. Single-use packaging avoided: ≈ ${(s.gramsAvoided / 1000).toFixed(2)} kg (${cfg.gramsPerSingleUse} g per container, estimate).</p>
        </div>
      </div>`;
  }

  function containersTab() {
    const db = ZAD.db;
    const list = db.containers.filter((c) => !cFilter || c.status === cFilter).slice().sort((a, b) => a.id.localeCompare(b.id));
    const actionsFor = (c) => {
      const b = [];
      if (['IN_USE', 'DISPENSED'].includes(c.status)) b.push(['LOST', 'Mark lost']);
      if (['CLEAN_AVAILABLE', 'RETURNED_DIRTY'].includes(c.status)) { b.push(['DAMAGED', 'Damaged']); b.push(['OUT_OF_SERVICE', 'Retire']); }
      if (['DAMAGED', 'OUT_OF_SERVICE', 'LOST'].includes(c.status)) b.push(['RETURNED_DIRTY', 'Restore → clean']);
      return b.map(([to, l]) => `<button class="btn btn-sm ${to === 'RETURNED_DIRTY' ? 'btn-ghost' : 'btn-danger'}" data-act="setContainer" data-id="${c.id}" data-to="${to}">${l}</button>`).join(' ');
    };
    return `<div class="card">
      <div class="card-head"><h3>Containers</h3>
        <div class="row">
          <select data-change="containerFilter" style="width:auto"><option value="">All statuses (${db.containers.length})</option>${ZAD.LIFECYCLE.concat(ZAD.EXTRA_STATUSES).map((s) => `<option value="${s}" ${s === cFilter ? 'selected' : ''}>${s} (${db.containers.filter((c) => c.status === s).length})</option>`).join('')}</select>
          <button class="btn btn-sm btn-primary" data-act="cleanAll">${icon.drop} Clean all dirty</button>
          <button class="btn btn-sm btn-ghost" data-act="exportCsv" data-kind="containers">${icon.download} CSV</button>
        </div></div>
      <div class="notice info" style="margin-bottom:12px">${icon.shield}<span>Lifecycle: CLEAN_AVAILABLE → RESERVED → DISPENSED → IN_USE → RETURNED_DIRTY → WASHING → SANITISING → DRYING → INSPECTION → CLEAN_AVAILABLE. A container can't be reserved until it passes inspection.</span></div>
      <div class="table-wrap" style="max-height:560px;overflow:auto"><table><thead><tr><th>ID</th><th>Type</th><th>Status</th><th class="num">Uses</th><th>Location</th><th>Last cleaned</th><th>Order</th><th></th></tr></thead><tbody>
      ${list.map((c) => `<tr><td class="mono"><b>${c.id}</b></td><td>${esc(c.type)}</td><td>${pill(c.status)}</td><td class="num">${c.cycles}</td><td class="small">${esc(c.location)}</td><td class="small">${c.lastCleaned ? fmtDateTime(c.lastCleaned) : '—'}</td><td class="mono small">${c.orderId ? `<a href="#/order/${c.orderId}">${ZAD.order(c.orderId).code}</a>` : ''}</td><td class="nowrap">${actionsFor(c)}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="divider"></div>
      <h3>Register new containers</h3>
      <form data-submit="registerContainers" class="row"><input type="number" name="n" min="1" max="200" value="10" style="width:100px"><select name="type" style="width:auto"><option value="rect">Rectangular 750 ml</option><option value="bowl">Round bowl 900 ml</option><option value="mini">Mini 350 ml</option></select><button class="btn btn-primary" type="submit">Register</button><span class="small muted">New containers go to the wash hub and must be cleaned before first use.</span></form>
    </div>`;
  }

  function machinesTab() {
    const db = ZAD.db;
    return `<div class="grid auto">${db.machines.map((m) => {
      const clean = ZAD.cleanAt(m.id).length;
      const dirty = db.containers.filter((c) => c.machineId === m.id && c.status === 'RETURNED_DIRTY').length;
      const fill = m.type === 'dispenser' ? clean / m.capacity : dirty / m.capacity;
      const recent = m.type === 'dispenser' ? db.orders.filter((o) => o.dispensedBy === m.id).length : db.refunds.filter((r) => r.machineId === m.id).length;
      return `<div class="card">
        <div class="row between"><span class="pill ${m.type === 'dispenser' ? 's-IN_USE' : 's-ok'}">${m.type === 'dispenser' ? 'Machine 1 · Dispenser' : 'Machine 2 · Return'}</span>${pill(m.status)}</div>
        <h3 style="margin-top:10px">${esc(m.short)}</h3><div class="small muted">${esc(m.name)}</div>
        <div class="small" style="margin:12px 0 4px">${m.type === 'dispenser' ? `Clean stock ${clean}/${m.capacity}` : `Dirty compartment ${dirty}/${m.capacity}`}</div>
        <div class="bar"><i style="width:${Math.min(100, fill * 100)}%;${(m.type === 'dispenser' ? fill < 0.2 : fill > 0.8) ? 'background:var(--amber)' : ''}"></i></div>
        <div class="tiny muted" style="margin-top:6px">${recent} ${m.type === 'dispenser' ? 'orders dispensed' : 'returns processed'} (all time)</div>
        ${m.alert ? `<div class="notice err" style="margin-top:10px">${icon.alert}<span>${esc(m.alert)}</span></div>` : ''}
        <div class="row" style="margin-top:12px"><button class="btn btn-sm ${m.status === 'ONLINE' ? 'btn-ghost' : 'btn-primary'}" data-act="toggleMachine" data-id="${m.id}">${m.status === 'ONLINE' ? 'Set maintenance' : 'Bring online'}</button><a class="btn btn-sm btn-ghost" href="#/${m.type === 'dispenser' ? 'm1' : 'm2'}" data-act="openMachine" data-id="${m.id}" data-type="${m.type}">Open simulator</a></div>
      </div>`;
    }).join('')}</div>`;
  }

  UI.act({
    openMachine(el) {
      try { localStorage.setItem(el.dataset.type === 'dispenser' ? 'zad_k1_machine' : 'zad_k2_machine', el.dataset.id); } catch (e) { /* ignore */ }
      location.hash = el.dataset.type === 'dispenser' ? '#/m1' : '#/m2';
      location.reload();
    }
  });

  function trucksTab() {
    const db = ZAD.db;
    if (!menuTruck || !ZAD.truck(menuTruck)) menuTruck = db.trucks[0].id;
    const dispensers = db.machines.filter((m) => m.type === 'dispenser');
    const items = db.menu.filter((m) => m.truckId === menuTruck);
    const openReq = db.requests.filter((r) => r.status === 'OPEN');
    return `<div class="stack">
      ${openReq.length ? `<div class="card"><h3>Container requests</h3>${openReq.map((r) => `<div class="row between" style="padding:6px 0"><span><b>${esc(ZAD.truck(r.truckId).name)}</b> needs ${r.n} clean containers at ${esc(ZAD.machine(r.dispenserId).short)} · ${UI.fmtDateTime(r.at)}</span><button class="btn btn-sm btn-primary" data-act="fulfil" data-id="${r.id}">Fulfil from other dispensers</button></div>`).join('')}</div>` : ''}
      <div class="card"><h3>Food trucks &amp; subscriptions</h3>
        <div class="table-wrap"><table><thead><tr><th>Truck</th><th>Area</th><th>Dispenser</th><th>Plan</th><th class="num">Uses this month</th><th class="num">Monthly</th></tr></thead><tbody>
        ${db.trucks.map((t) => { const s = ZAD.truckStats(t.id); return `<tr><td>${esc(t.emoji)} <b>${esc(t.name)}</b></td><td>${esc(t.area)}</td><td>${esc(ZAD.machine(t.dispenserId).short)}</td>
          <td><select data-change="setPlan" data-truck="${t.id}" style="width:auto;padding:4px 8px">${Object.keys(ZAD.PLANS).map((p) => `<option ${s.sub && s.sub.plan === p ? 'selected' : ''}>${p}</option>`).join('')}</select></td>
          <td class="num">${s.usedThisMonth} / ${s.plan ? s.plan.included.toLocaleString() : '—'}</td><td class="num">${s.plan ? money(s.plan.price) : '—'}</td></tr>`; }).join('')}
        </tbody></table></div>
        <div class="divider"></div>
        <h3>Add a food truck</h3>
        <form data-submit="addTruck" class="grid g3" style="align-items:end">
          <label class="field"><span>Name</span><input type="text" name="name" required></label>
          <label class="field"><span>Emoji</span><input type="text" name="emoji" value="🚚" maxlength="4"></label>
          <label class="field"><span>Cuisine</span><input type="text" name="cuisine" placeholder="e.g. Grilled corn &amp; snacks"></label>
          <label class="field"><span>Dispenser</span><select name="dispenserId">${dispensers.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select></label>
          <label class="field"><span>Plan</span><select name="plan">${Object.entries(ZAD.PLANS).map(([p, v]) => `<option value="${p}">${p} · ${money(v.price)} · ${v.included.toLocaleString()} uses</option>`).join('')}</select></label>
          <button class="btn btn-primary" type="submit">Add truck</button>
        </form>
      </div>
      <div class="card"><div class="card-head"><h3>Menus</h3><select data-change="menuTruck" style="width:auto">${db.trucks.map((t) => `<option value="${t.id}" ${t.id === menuTruck ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>
        <div class="table-wrap"><table><thead><tr><th></th><th>Item</th><th>Category</th><th class="num">Price</th><th>Container</th><th>Status</th><th></th></tr></thead><tbody>
        ${items.map((m) => `<tr><td style="font-size:22px">${esc(m.emoji)}</td><td><b>${esc(m.name)}</b></td><td>${esc(m.category)}</td><td class="num">${money(m.price)}</td><td>${m.needsContainer ? 'Yes' : 'No'}</td><td>${m.available ? pill('ok', 'Available') : pill('CANCELLED', 'Sold out')}</td><td><button class="btn btn-sm btn-ghost" data-act="toggleMenu" data-id="${m.id}">${m.available ? 'Mark sold out' : 'Make available'}</button></td></tr>`).join('') || '<tr><td colspan="7" class="muted">No items yet.</td></tr>'}
        </tbody></table></div>
        <form data-submit="addMenuItem" class="grid g4" style="align-items:end;margin-top:12px">
          <label class="field"><span>Item name</span><input type="text" name="name" required></label>
          <label class="field"><span>Price (QAR)</span><input type="number" name="price" min="1" step="0.5" required></label>
          <label class="field"><span>Category</span><input type="text" name="category" value="Mains"></label>
          <label class="field"><span>Emoji</span><input type="text" name="emoji" value="🍽️" maxlength="4"></label>
          <label class="check"><input type="checkbox" name="needsContainer" checked><span>Served in a Zad container</span></label>
          <button class="btn btn-primary" type="submit">Add item</button>
        </form>
      </div>
    </div>`;
  }

  function financeTab() {
    const s = ZAD.stats();
    const m = ZAD.stats('month');
    const cfg = ZAD.db.config;
    // Brief §13 illustrative model, recalculated from the current settings
    const trucks = 5, perDay = 40, days = 30, tx = trucks * perDay * days;
    const fee = cfg.packagingFee - cfg.deposit;
    const gross = tx * fee;
    const rewardCost = Math.round((tx / (cfg.rewardAfter + 1)) * fee);
    const subs = trucks * 600;
    const rev = gross - rewardCost + subs + cfg.adRevenueMonthly;
    const exp = [['Water and electricity', 600], ['Cleaning and sanitisation materials', 500], ['Machine maintenance', 700], ['Labour and operations', 2000], ['Container replacement', 500], ['Machine depreciation', 1500], ['Software and payment operations', 200]];
    const expTotal = exp.reduce((a, [, v]) => a + v, 0);
    return `<div class="stack">
      <div class="grid g4">
        ${kpi('Packaging payments collected', money(s.packagingCharged), 'all time')}
        ${kpi('Refundable deposit liability', money(s.liability), 'held separately — not revenue', true)}
        ${kpi('Net service revenue', money(s.netService), `this month ${money(m.netService)}`)}
        ${kpi('Forfeited deposits (lost)', money(s.forfeited), `${ZAD.db.forfeits.length} container(s)`)}
      </div>
      <div class="grid g2" style="align-items:start">
        <div class="card"><div class="card-head"><h3>Ledger (all time, demo data)</h3>${simTag()}</div>
          <div class="summary-line"><span>Packaging payments received</span><b>${money(s.packagingCharged)}</b></div>
          <div class="summary-line"><span>− Deposits refunded on return</span><b>${money(s.refundsIssued - s.rewardCost)}</b></div>
          <div class="summary-line"><span>− Extra refund for free 6th-use rewards</span><b>${money(s.rewardCost)}</b></div>
          <div class="summary-line"><span>− Deposits still held (liability)</span><b>${money(s.liability)}</b></div>
          <div class="summary-line"><span>− Service fees on containers not yet returned (deferred)</span><b>${money(s.packagingCharged - s.refundsIssued - s.liability - s.netService - s.forfeited)}</b></div>
          <div class="summary-line total"><span>= Earned: service fees + forfeits</span><span>${money(s.netService + s.forfeited)}</span></div>
          <div class="divider"></div>
          <div class="summary-line small"><span>Subscriptions (monthly run-rate)</span><b>${money(s.subscriptionRevenue)}</b></div>
          <div class="summary-line small"><span>Advertising &amp; sponsorship (assumption)</span><b>${money(cfg.adRevenueMonthly)}</b></div>
          <div class="summary-line small muted"><span>Meal sales (belong to the trucks)</span><span>${money(s.mealSales)}</span></div>
          <div class="row" style="margin-top:12px"><button class="btn btn-sm btn-ghost" data-act="exportCsv" data-kind="orders">${icon.download} Orders CSV</button><button class="btn btn-sm btn-ghost" data-act="exportCsv" data-kind="refunds">${icon.download} Refunds CSV</button></div>
        </div>
        <div class="card"><h3>Illustrative monthly model</h3>
          <p class="tiny muted">Brief §13 assumptions: ${trucks} trucks × ${perDay} orders/day × ${days} days = ${tx.toLocaleString()} packaging uses, all returned. Recalculated with the current settings.</p>
          <div class="summary-line small"><span>Service fees before rewards (${tx.toLocaleString()} × ${money(fee)})</span><b>${money(gross)}</b></div>
          <div class="summary-line small"><span>Loyalty reward cost (1 in ${cfg.rewardAfter + 1})</span><b>− ${money(rewardCost)}</b></div>
          <div class="summary-line small"><span>Subscriptions (${trucks} × QAR 600)</span><b>${money(subs)}</b></div>
          <div class="summary-line small"><span>Advertising &amp; sponsorship</span><b>${money(cfg.adRevenueMonthly)}</b></div>
          <div class="summary-line"><span><b>Revenue</b></span><b>${money(rev)}</b></div>
          ${exp.map(([k, v]) => `<div class="summary-line small muted"><span>${k}</span><span>− ${money(v)}</span></div>`).join('')}
          <div class="summary-line total"><span>Operating profit</span><span>${money(rev - expTotal)} · ${pct((rev - expTotal) / rev)}</span></div>
          <p class="tiny muted">Illustrative only — excludes machine manufacturing, installation, site rental, payment fees and taxes. Not a validated forecast.</p>
        </div>
      </div>
    </div>`;
  }

  function settingsTab() {
    const cfg = ZAD.db.config;
    return `<div class="grid g2" style="align-items:start">
      <div class="card"><h3>Packaging &amp; loyalty rules</h3>
        <form data-submit="saveConfig" class="stack">
          <label class="field"><span>Packaging payment per container (QAR)</span><input type="number" name="packagingFee" min="1" step="0.5" value="${cfg.packagingFee}"></label>
          <label class="field"><span>Refundable deposit (QAR)</span><input type="number" name="deposit" min="0" step="0.5" value="${cfg.deposit}"></label>
          <label class="field"><span>Completed cycles before the free use</span><input type="number" name="rewardAfter" min="1" max="20" value="${cfg.rewardAfter}"></label>
          <label class="field"><span>Advertising revenue assumption (QAR / month)</span><input type="number" name="adRevenueMonthly" min="0" value="${cfg.adRevenueMonthly}"></label>
          <button class="btn btn-primary" type="submit">Save settings</button>
          <p class="tiny muted">Existing orders keep the fee and deposit they were paid with.</p>
        </form>
      </div>
      <div class="card"><h3>Demo data</h3>
        <p class="small muted">All data lives in this browser (localStorage) and is shared by every Zad tab you open here — customer site, both machines and both dashboards stay in sync.</p>
        <button class="btn btn-danger" data-act="resetDemo">${icon.reset} Reset demo data</button>
        <div class="divider"></div>
        <h3>What is simulated</h3>
        <ul class="small" style="padding-left:18px;margin:0">
          <li>Payments and refunds (no real money)</li><li>QR / RFID scanners, card reader, door and weight sensors</li><li>Washing, sanitisation, drying and inspection readings</li><li>Environmental estimates (${cfg.gramsPerSingleUse} g per avoided container)</li><li>Map distances (fixed demo location)</li>
        </ul>
      </div>
    </div>`;
  }

  function activityTab() {
    const log = ZAD.db.activity.slice(0, 150);
    const colors = { order: 's-PENDING', dispense: 's-DISPENSED', return: 's-ok', cleaning: 's-WASHING', container: 's-IN_USE', machine: 's-MAINTENANCE', config: 's-RESERVED' };
    return `<div class="card"><div class="card-head"><h3>Activity log</h3><span class="small muted">Latest ${log.length} events · audit trail of orders, payments, refunds and cleaning</span></div>
      <div class="table-wrap" style="max-height:620px;overflow:auto"><table><thead><tr><th>Time</th><th>Type</th><th>Event</th></tr></thead><tbody>
      ${log.map((l) => `<tr><td class="nowrap small">${fmtDateTime(l.at)}</td><td><span class="pill ${colors[l.type] || ''}">${esc(l.type)}</span></td><td class="small">${esc(l.msg)}</td></tr>`).join('')}
      </tbody></table></div></div>`;
  }

  VIEWS.admin = {
    iface: 'ops', title: 'Admin dashboard',
    enter(r) { if (r.params[0]) tab = r.params[0]; },
    render() {
      const tabs = [['overview', 'Overview'], ['containers', 'Containers'], ['machines', 'Machines'], ['trucks', 'Trucks & menus'], ['finance', 'Finance'], ['settings', 'Settings'], ['activity', 'Activity log']];
      const body = { overview, containers: containersTab, machines: machinesTab, trucks: trucksTab, finance: financeTab, settings: settingsTab, activity: activityTab }[tab] || overview;
      return `<div class="ops-head"><div class="wrap">
          ${UI.logo({ size: 30 })}<div><div class="tiny muted">Operations</div><b>Admin dashboard</b></div>
          <div class="tabs" style="margin-left:auto">${tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-act="adminTab" data-tab="${k}">${l}</button>`).join('')}</div>
        </div></div>
        <div class="wrap"><section class="block stack">${body()}</section></div>`;
    }
  };
})();
