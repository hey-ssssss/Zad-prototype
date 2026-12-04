/* Router, page shells and the demo bar that ties all Zad interfaces together. */
(function () {
  'use strict';
  const { esc, icon } = UI;
  const VIEWS = window.VIEWS;
  const root = document.getElementById('app');
  let currentKey = null;
  let currentView = null;
  let pendingRemote = false;
  const BIZ_APP = new URLSearchParams(location.search).get('app') === 'biz';

  function parse() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
    // only two places exist: the machine page, and the phone app that lives inside it
    // the phone runs one of two apps: the customer app, or Zad Business for partners (?app=biz)
    const home = BIZ_APP ? 'biz' : 'wallet';
    let name = parts[0] || (UI.EMBED ? home : 'showcase');
    if (!UI.EMBED) name = 'showcase';
    else if (!VIEWS[name] || VIEWS[name].iface !== (BIZ_APP ? 'partner' : 'customer')) name = home;
    return { name, params: parts.slice(1), query: new URLSearchParams(qs || ''), key: h };
  }

  const IFACE_LINKS = [
    ['showcase', '#/showcase', 'sparkle', 'Machine + Phone'],
    ['customer', '#/', 'phone', 'Customer app'],
    ['m1', '#/m1', 'box', 'Machine 1 · Dispenser'],
    ['m2', '#/m2', 'recycle', 'Machine 2 · Return'],
    ['truck-dash', '#/truck-dash', 'truck', 'Food truck'],
    ['admin', '#/admin', 'chart', 'Admin']
  ];

  function demoBar(r, view) {
    const active = view.iface === 'customer' ? 'customer' : r.name;
    return `<div class="demo-bar"><div class="wrap">
      <span class="tag">PROTOTYPE</span>
      ${IFACE_LINKS.slice(0, 1).map(([k, href, ic, label]) => `<a href="${href}" class="${active === k ? 'on' : ''}" title="${label}">${icon[ic]}<span class="lbl-txt">${label}</span></a>`).join('')}
      <span class="note">${siteAr() ? 'الدفع والاسترداد والأجهزة والتنظيف كلها تجريبية' : 'Payments, refunds, hardware &amp; cleaning are simulated'}</span>
      <button class="globe-btn" onclick="ZAD_toggleLang()" title="${siteAr() ? 'Switch to English' : 'التحويل للعربي'}" aria-label="Change language"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9M12 3c-2.5 2.6-3.8 5.6-3.8 9s1.3 6.4 3.8 9"/></svg><span>${siteAr() ? 'English' : 'عربي'}</span></button>
    </div></div>`;
  }
  function siteAr() { try { return localStorage.getItem('zad_kiosk_lang') === 'ar'; } catch (e) { return false; } }
  window.ZAD_toggleLang = function () {
    const next = siteAr() ? 'en' : 'ar';
    try { localStorage.setItem('zad_kiosk_lang', next); localStorage.setItem('zad_phone_lang', next); } catch (e) { /* ignore */ }
    location.reload();
  };

  function phoneShell(r, inner) {
    const n = window.CART.cartCount();
    const nav = [['wallet', '#/wallet', 'leaf', 'My Zad'], ['trucks', '#/trucks', 'truck', 'Order'], ['rewards', '#/rewards', 'gift', 'Rewards'], ['stations', '#/stations', 'map', 'Stations'], ['profile', '#/profile', 'user', 'Profile']];
    const on = (k) => r.name === k || (k === 'trucks' && (r.name === 'truck' || r.name === 'cart'));
    return `<div class="statusbar"><b>9:41</b><span>●●● 5G ▮</span></div>
      <header class="site-header"><div class="wrap">
        <a href="#/wallet" style="text-decoration:none">${UI.logo({ size: 28 })}</a>
        <div class="header-actions"><a class="icon-btn" href="#/settings" aria-label="Settings">${icon.settings.replace('<svg', '<svg style="width:18px"')}</a><a class="icon-btn cart-btn" href="#/cart" aria-label="Cart">${icon.cart.replace('<svg', '<svg style="width:18px"')}${n ? `<span class="badge">${n}</span>` : ''}</a></div>
      </div></header>
      <main>${inner}</main>
      <nav class="mobile-nav">${nav.map(([k, href, ic, l]) => `<a href="${href}" class="${on(k) ? 'on' : ''}">${icon[ic]}${l}</a>`).join('')}</nav>`;
  }

  function bizShell(r, inner) {
    const nav = [['biz', '#/biz', 'box', 'Machines'], ['biz-sales', '#/biz-sales', 'chart', 'Sales'], ['biz-ads', '#/biz-ads', 'sparkle', 'Advertise']];
    return `<div class="statusbar"><b>9:41</b><span>●●● 5G ▮</span></div>
      <header class="site-header biz-header"><div class="wrap">
        <a href="#/biz" style="text-decoration:none">${UI.logo({ size: 28 })}</a><span class="biz-tag">Business</span><span style="flex:1"></span><a class="icon-btn" href="#/biz-settings" aria-label="Settings">${icon.settings.replace('<svg', '<svg style="width:18px"')}</a>
      </div></header>
      <main>${inner}</main>
      <nav class="mobile-nav">${nav.map(([k, href, ic, l]) => `<a href="${href}" class="${r.name === k ? 'on' : ''}">${icon[ic] || icon.box}${l}</a>`).join('')}</nav>`;
  }

  function customerShell(r, inner) {
    if (UI.EMBED) return phoneShell(r, inner);
    const u = ZAD.currentUser();
    const n = window.CART.cartCount();
    const nav = [['home', '#/', 'home', 'Home'], ['trucks', '#/trucks', 'truck', 'Order'], ['rewards', '#/rewards', 'gift', 'Rewards'], ['stations', '#/stations', 'map', 'Stations'], ['profile', '#/profile', 'user', 'Profile']];
    const on = (k) => r.name === k || (k === 'trucks' && (r.name === 'truck' || r.name === 'cart'));
    return `<header class="site-header"><div class="wrap">
        <a href="#/" style="text-decoration:none">${UI.logo({ size: 32 })}</a>
        <nav class="site-nav">${nav.slice(1).map(([k, href, , l]) => `<a href="${href}" class="${on(k) ? 'on' : ''}">${l === 'Order' ? 'Food trucks' : l}</a>`).join('')}</nav>
        <div class="header-actions">
          <a class="icon-btn cart-btn" href="#/cart" aria-label="Cart">${icon.cart.replace('<svg', '<svg style="width:18px"')}${n ? `<span class="badge">${n}</span>` : ''}</a>
          ${u ? `<a class="user-chip" href="#/profile"><span class="avatar">${esc(u.name[0])}</span><span class="nm">${esc(u.name.split(' ')[0])}</span></a>` : `<a class="btn btn-sm btn-primary" href="#/signin">Sign in</a>`}
        </div>
      </div></header>
      <main>${inner}</main>
      <footer class="site-foot"><div class="wrap row between">
        <div>${UI.logo({ size: 22 })}<div style="margin-top:6px">Good Food. Less Waste. · Reusable Packaging as a Service</div></div>
        <div class="small">Prototype for demonstration. No real payments are processed.</div>
      </div></footer>
      <nav class="mobile-nav">${nav.map(([k, href, ic, l]) => `<a href="${href}" class="${on(k) ? 'on' : ''}">${icon[ic]}${l}</a>`).join('')}</nav>`;
  }

  function render(isNav) {
    const r = parse();
    const view = VIEWS[r.name] || VIEWS.home;
    if (isNav) {
      if (currentView && currentView.leave) currentView.leave();
      if (view.enter) UI.safely(() => view.enter(r));
      currentView = view;
      currentKey = r.key;
    } else if (view.partialId && view.partial) {
      // screens with an embedded phone only redraw their own part, so the phone is never reloaded
      const host = document.getElementById(view.partialId);
      if (host) { try { host.innerHTML = view.partial(r); } catch (e) { console.error(e); } return; }
    }
    let inner;
    try { inner = view.render(r); }
    catch (e) { console.error(e); inner = `<div class="wrap block"><div class="notice err">${icon.alert}<span>Something went wrong showing this page: ${esc(e.message)}</span></div><a class="btn" href="#/">Home</a></div>`; }
    document.body.className = (view.iface === 'partner' ? 'customer partner' : view.iface) + (UI.EMBED ? ' embed' : '');
    root.innerHTML = (UI.EMBED ? '' : demoBar(r, view)) +(view.iface === 'partner' ? bizShell(r, inner) : view.iface === 'customer' ? customerShell(r, inner) : `<main>${inner}</main>`);
    document.title = `${view.title} · Zad | زاد`;
    if (view.after) UI.safely(() => view.after(r));
    if (UI.EMBED && window.PHONE_I18N) { PHONE_I18N.applyDir(); PHONE_I18N.translate(root); }
    if (isNav) window.scrollTo(0, 0);
  }

  function isTyping() {
    const a = document.activeElement;
    return a && root.contains(a) && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT') && a.type !== 'checkbox' && a.type !== 'radio';
  }

  function rerender() {
    const y = window.scrollY;
    render(false);
    window.scrollTo(0, y);
  }

  window.APP = {
    rerender,
    go(hash) { if (location.hash === hash) render(true); else location.hash = hash; }
  };

  UI.act({
    demoGuide() {
      UI.modal(`<div class="row between"><h3 style="margin:0">Demo guide</h3><button class="icon-btn" data-act="closeModal">✕</button></div>
        <p class="small muted">Open several tabs (customer, Machine 1, Machine 2, truck, admin) side by side — they update each other live.</p>
        <h4>Scenario 1 · first order (guest or Sara)</h4>
        <ol class="small" style="padding-left:18px">
          <li><a href="#/truck/T-DUNE" data-act="closeModal">Dune Burgers</a> → add the <b>QAR 25</b> Classic Smash Burger → cart shows <b>QAR 5</b> packaging → pay <b>QAR 30</b>.</li>
          <li>Order page shows the QR → <b>Open Machine 1</b> → it verifies the QR and dispenses a container.</li>
          <li><a href="#/truck-dash/T-DUNE" data-act="closeModal">Truck dashboard</a> → Accept → Start preparing → Mark ready.</li>
          <li><b>Machine 2</b> → scan the container → insert → <b>QAR 4 refunded</b> → watch the cleaning cycle.</li>
          <li><a href="#/admin" data-act="closeModal">Admin</a> → container back to CLEAN_AVAILABLE, revenue and return rate updated.</li>
        </ol>
        <h4>Scenario 2 · the free 6th use</h4>
        <ol class="small" style="padding-left:18px">
          <li><button class="btn btn-sm btn-ghost" data-act="guideSignIn" data-id="U-AHMED">Sign in as Ahmed (5 stamps)</button></li>
          <li>Order any meal → the cart says the reward is ready.</li>
          <li>Machine 1 → truck dashboard → Machine 2: refund is <b>QAR 5</b> and the stamp card resets.</li>
        </ol>
        <div class="row" style="justify-content:space-between;margin-top:12px"><button class="btn btn-sm btn-danger" data-act="resetDemo">${icon.reset} Reset demo data</button><button class="btn btn-sm btn-primary" data-act="closeModal">Got it</button></div>`);
    },
    guideSignIn(el) { UI.closeModal(); ZAD.signIn(el.dataset.id); UI.toast(`Signed in as ${ZAD.user(el.dataset.id).name}`); APP.go('#/trucks'); }
  });

  ZAD.load();
  ZAD.on((reason) => {
    if (reason === 'remote' && isTyping()) { pendingRemote = true; return; }
    rerender();
  });
  document.addEventListener('focusout', () => { if (pendingRemote) setTimeout(() => { if (!isTyping() && pendingRemote) { pendingRemote = false; rerender(); } }, 50); });
  window.addEventListener('hashchange', () => render(true));
  // the language chosen in one phone app applies to the other one too
  window.addEventListener('storage', (e) => { if (UI.EMBED && e.key === 'zad_phone_lang') rerender(); });
  render(true);
  if (UI.EMBED) { if (BIZ_APP) window.BIZ.init(); else window.PHONE.init(); }
})();
