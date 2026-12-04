/* Shared UI helpers: escaping, icons, logo, QR codes, toasts, modals and the click/submit action registry. */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => ZAD.money(n);

  const svg = (d, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra || ''}>${d}</svg>`;
  const icon = {
    leaf: svg('<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14"/><path d="M5 19c3-4 6-7 10-9"/>'),
    qr: svg('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>'),
    card: svg('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>'),
    nfc: svg('<path d="M8 8.5a5 5 0 0 1 0 7M11.5 6a9 9 0 0 1 0 12M15 3.5a13 13 0 0 1 0 17"/>'),
    recycle: svg('<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>'),
    drop: svg('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'),
    gift: svg('<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M2.5 9h19v-3h-19zM12 6v14.5"/><path d="M12 6c-2-3-6-3-6-.5S10 6 12 6zm0 0c2-3 6-3 6-.5S14 6 12 6z"/>'),
    home: svg('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
    cart: svg('<path d="M3 4h2l2.5 11h11L21 7H6.2"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
    map: svg('<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
    truck: svg('<path d="M2.5 6h11v10h-11zM13.5 9.5h4l3 3.5v3h-7z"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="2.6"'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>', 'stroke-width="2.4"'),
    arrowR: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    arrowL: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    arrowD: svg('<path d="M12 4v15M6 13l6 6 6-6"/>', 'stroke-width="2.4"'),
    box: svg('<path d="M3 8h18v10.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/><path d="M2 5.5h20V8H2z"/><path d="M9 12h6"/>'),
    shield: svg('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
    chart: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    settings: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>'),
    reset: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.01"/>'),
    alert: svg('<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.01"/>'),
    phone: svg('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18.5h2"/>'),
    cash: svg('<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v.01M18 14.5v.01"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>', 'stroke-width="2.4"'),
    minus: svg('<path d="M5 12h14"/>', 'stroke-width="2.4"'),
    download: svg('<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>'),
    sparkle: svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')
  };

  const leafMark = (size, color) => `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 40C8 22 20 9 41 7c0 21-13 33-31 33z" fill="${color || 'currentColor'}" opacity=".9"/><path d="M8 40c7-9 15-16 26-23" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`;
  const logo = (opts) => {
    opts = opts || {};
    const s = opts.size || 30;
    return `<span class="logo" style="font-size:${Math.round(s * 0.72)}px">${leafMark(s, opts.leaf)}<span class="ar" style="font-size:1.1em">زاد</span><span class="bar"></span><span>Zad</span></span>`;
  };

  function qr(text, opts) {
    opts = opts || {};
    const size = opts.size || 180;
    try {
      if (typeof window.qrcode === 'function') {
        const q = window.qrcode(0, 'M');
        q.addData(String(text));
        q.make();
        return `<div class="qr" style="width:${size}px">${q.createImgTag(6, 2, 'QR code ' + esc(text))}</div>`;
      }
    } catch (e) { /* fall through to offline placeholder */ }
    // Offline fallback: a deterministic pattern (not scannable) so the layout still works without internet
    let h = 2166136261; for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    const n = 21; let cells = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      let on;
      if (finder) { const fx = x % 14 % 7, fy = y % 14 % 7; on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5); }
      else { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; on = (h & 3) === 0; }
      if (on) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
    return `<div class="qr" style="width:${size}px" title="Offline QR preview"><svg viewBox="-1 -1 23 23" fill="#1F2A1E">${cells}</svg></div>`;
  }

  const pill = (status, label) => `<span class="pill s-${esc(status)}">${esc(label || String(status).replace(/_/g, ' '))}</span>`;
  const simTag = (txt) => `<span class="pill sim">${esc(txt || 'Simulated')}</span>`;
  const fmtTime = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const fmtDate = (t) => new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short' });
  const fmtDateTime = (t) => `${fmtDate(t)}, ${fmtTime(t)}`;
  const pct = (x) => (x == null ? '—' : `${Math.round(x * 1000) / 10}%`);
  const methodLabel = (m) => ({ card: 'Card', apple_pay: 'Apple Pay', google_pay: 'Google Pay', cash: 'Cash' }[m] || m);

  function stamps(count, opts) {
    opts = opts || {};
    const need = ZAD.db.config.rewardAfter;
    const total = need + 1;
    const leaf = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C5 10 11 5 20 4c0 9-5 15-15 15z" fill="currentColor"/><path d="M5.5 18.5C9 15 12 12 16 8.5" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';
    let html = `<div class="stamps" style="grid-template-columns:repeat(${total},1fr)">`;
    for (let i = 1; i <= total; i++) {
      if (i === total) html += `<div class="stamp gift ${count >= need ? 'ready' : ''} ${opts.next === i ? 'next' : ''}" title="Free packaging use">${icon.gift}<em>FREE</em></div>`;
      else html += `<div class="stamp ${i <= count ? 'got' : ''} ${opts.pop === i ? 'pop' : ''} ${opts.next === i ? 'next' : ''}">${i <= count ? leaf : `<span>${i}</span>`}</div>`;
    }
    html += '</div>';
    if (opts.labels !== false) {
      html += `<div class="stamp-labels" style="grid-template-columns:repeat(${total},1fr)">`;
      for (let i = 1; i <= total; i++) html += `<span>${i === total ? 'Free' : i}</span>`;
      html += '</div>';
    }
    return html;
  }

  function rewardMessage(count) {
    const need = ZAD.db.config.rewardAfter;
    if (count >= need) return { title: 'Your next packaging use is free!', body: `Return your next container to get the full ${money(ZAD.db.config.packagingFee)} back.` };
    const left = need - count;
    return { title: `${left} more return${left === 1 ? '' : 's'} to a free packaging use`, body: `After ${need} completed cycles, your ${ordinal(need + 1)} return refunds the full ${money(ZAD.db.config.packagingFee)}.` };
  }
  const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');

  /* ---------- toasts & modal ---------- */
  function toast(msg, type) {
    const host = document.getElementById('toast');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' error' : '');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => el.remove(), type === 'error' ? 5200 : 3200);
  }
  function modal(html) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-back" data-act="closeModal" data-self="1"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
  }
  function closeModal() { document.getElementById('modal-root').innerHTML = ''; }

  /* ---------- action registry ---------- */
  const actions = {
    closeModal: (el, e) => { if (el.dataset.self && e.target !== el) return; closeModal(); }
  };
  function act(map) { Object.assign(actions, map); }
  function safely(fn) {
    try { const r = fn(); if (r && typeof r.catch === 'function') r.catch(report); } catch (err) { report(err); }
  }
  function report(err) {
    toast(err && err.message ? err.message : String(err), 'error');
    if (!err || err.name !== 'ZadError') console.error(err);
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = actions[el.dataset.act];
    if (!fn) return;
    if (el.dataset.self && e.target !== el) return;
    e.preventDefault();
    safely(() => fn(el, e));
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-submit]');
    if (!f) return;
    e.preventDefault();
    const fn = actions[f.dataset.submit];
    if (fn) safely(() => fn(Object.fromEntries(new FormData(f)), f));
  });
  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-change]');
    if (!el) return;
    const fn = actions[el.dataset.change];
    if (fn) safely(() => fn(el, e));
  });

  function download(name, text, type) {
    const blob = new Blob([text], { type: type || 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const csv = (rows) => rows.map((r) => r.map((v) => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\n');

  // ?embed=1 → the customer app is running inside the phone on the Machine + Phone screen
  const EMBED = new URLSearchParams(location.search).has('embed');

  /* Laser-engraved Code 39 barcode with the serial number under it (the mark on the bottom of every Zad container).
     Code 39 is a real symbology, so a handheld scanner can read it off the screen. */
  const C39 = { '0': '000110100', '1': '100100001', '2': '001100001', '3': '101100000', '4': '000110001', '5': '100110000', '6': '001110000', '7': '000100101', '8': '100100100', '9': '001100100',
    A: '100001001', B: '001001001', C: '101001000', D: '000011001', E: '100011000', F: '001011000', G: '000001101', H: '100001100', I: '001001100', J: '000011100', K: '100000011', L: '001000011', M: '101000010',
    N: '000010011', O: '100010010', P: '001010010', Q: '000000111', R: '100000110', S: '001000110', T: '000010110', U: '110000001', V: '011000001', W: '111000000', X: '010010001', Y: '110010000', Z: '011010000',
    '-': '010000101', '.': '110000100', ' ': '011000100', '*': '010010100' };
  function barcode(text, opts) {
    opts = opts || {};
    const code = '*' + String(text).toUpperCase().replace(/[^0-9A-Z. -]/g, '') + '*';
    const n = 1; const w = 2.6; let x = 0; let bars = '';
    for (const ch of code) {
      const p = C39[ch];
      for (let i = 0; i < 9; i++) { const width = p[i] === '1' ? w : n; if (i % 2 === 0) bars += `<rect x="${x.toFixed(1)}" y="0" width="${width}" height="40"/>`; x += width; }
      x += n; // gap between characters
    }
    const W = x - n;
    return `<div class="steel-tag ${opts.cls || ''}" style="${opts.width ? `width:${opts.width}px` : ''}">
      <svg viewBox="-8 -4 ${(W + 16).toFixed(1)} 48" preserveAspectRatio="none" aria-label="Barcode ${esc(text)}"><g class="bars">${bars}</g></svg>
      <div class="serial">${esc(text)}</div></div>`;
  }

  /* Stainless-steel container drawings: rect (rectangular with clip lid), bowl (round with lid), mini (small box) */
  let boxSeq = 0;
  function boxArt(kind, w) {
    const id = 'bx' + (++boxSeq);
    const defs = `<defs><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9AA19D"/><stop offset=".22" stop-color="#E9ECEA"/><stop offset=".5" stop-color="#B8BEBA"/><stop offset=".78" stop-color="#F4F6F4"/><stop offset="1" stop-color="#8E9591"/></linearGradient>
      <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FAFBFA"/><stop offset="1" stop-color="#C3C8C5"/></linearGradient></defs>`;
    let body;
    if (kind === 'bowl') {
      body = `<ellipse cx="60" cy="74" rx="46" ry="8" fill="rgba(0,0,0,.12)"/>
        <path d="M14 40 Q16 72 60 74 Q104 72 106 40 Z" fill="url(#${id}a)" stroke="#7F8783" stroke-width="1"/>
        <ellipse cx="60" cy="40" rx="46" ry="10" fill="url(#${id}b)" stroke="#7F8783" stroke-width="1"/>
        <ellipse cx="60" cy="36" rx="40" ry="8" fill="url(#${id}a)" opacity=".9"/>
        <rect x="52" y="24" width="16" height="9" rx="4" fill="url(#${id}a)" stroke="#7F8783" stroke-width=".8"/>`;
    } else if (kind === 'mini') {
      body = `<ellipse cx="60" cy="72" rx="34" ry="6" fill="rgba(0,0,0,.12)"/>
        <rect x="28" y="44" width="64" height="26" rx="6" fill="url(#${id}a)" stroke="#7F8783" stroke-width="1"/>
        <path d="M26 44 L32 34 H88 L94 44 Z" fill="url(#${id}b)" stroke="#7F8783" stroke-width="1"/>
        <rect x="44" y="37" width="32" height="5" rx="2" fill="#D9DDDA" stroke="#9AA19D" stroke-width=".6"/>
        <rect x="38" y="50" width="6" height="10" rx="2" fill="#A7AEAA"/><rect x="76" y="50" width="6" height="10" rx="2" fill="#A7AEAA"/>`;
    } else {
      body = `<ellipse cx="60" cy="74" rx="50" ry="7" fill="rgba(0,0,0,.12)"/>
        <rect x="10" y="40" width="100" height="32" rx="7" fill="url(#${id}a)" stroke="#7F8783" stroke-width="1"/>
        <path d="M7 40 L15 26 H105 L113 40 Z" fill="url(#${id}b)" stroke="#7F8783" stroke-width="1"/>
        <rect x="8" y="38" width="104" height="5" rx="2" fill="#C9CECB" stroke="#8E9591" stroke-width=".6"/>
        <rect x="4" y="42" width="8" height="16" rx="2" fill="#A7AEAA" stroke="#7F8783" stroke-width=".6"/><rect x="108" y="42" width="8" height="16" rx="2" fill="#A7AEAA" stroke="#7F8783" stroke-width=".6"/>
        <rect x="48" y="30" width="24" height="5" rx="2" fill="#E3E6E4" stroke="#9AA19D" stroke-width=".6"/>`;
    }
    return `<svg class="box-art" viewBox="0 18 120 64" width="${w || 60}" aria-hidden="true">${defs}${body}</svg>`;
  }

  // Language card for the phone apps' Settings pages
  function langCard() {
    const cur = window.PHONE_I18N ? PHONE_I18N.get() : 'en';
    return `<div class="card stack lang-card" style="gap:10px"><div class="lang-head"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9M12 3c-2.5 2.6-3.8 5.6-3.8 9s1.3 6.4 3.8 9"/></svg><b>Language</b></div>
      <div class="lang-pick"><button class="${cur === 'en' ? 'on' : ''}" data-act="phoneLang" data-l="en"><span dir="ltr">English</span></button><button class="${cur === 'ar' ? 'on' : ''}" data-act="phoneLang" data-l="ar"><span dir="rtl" lang="ar">العربية</span></button></div></div>`;
  }
  // a reusable steel cutlery set (fork, knife, spoon) wrapped in a Zad band
  function cutleryArt(w) {
    const h = Math.round(w * 1.15);
    return `<svg class="cutlery-art" width="${w}" height="${h}" viewBox="0 0 60 70" aria-label="Steel cutlery set"><defs><linearGradient id="stl" x1="0" x2="1"><stop offset="0" stop-color="#9AA3A6"/><stop offset=".45" stop-color="#F2F5F6"/><stop offset="1" stop-color="#8C9598"/></linearGradient></defs>
      <g fill="url(#stl)" stroke="#6E777A" stroke-width=".6">
        <path d="M12 4h2v14h1.5V4h2v14h1.5V4h2v16c0 3-2 5-3.5 5.5V66a2 2 0 0 1-4 0V25.5C14 25 12 23 12 20z"/>
        <path d="M30 4c4 2 6 9 6 18 0 3-1.5 4-3 4.5V66a2 2 0 0 1-4 0V4z"/>
        <path d="M46 4c4 0 6.5 4.5 6.5 10S50 23.5 48 24.5V66a2 2 0 0 1-4 0V24.5C42 23.5 39.5 20 39.5 14S42 4 46 4z"/>
      </g>
      <rect x="8" y="40" width="48" height="10" rx="3" fill="#3D5A33"/><text x="32" y="47.6" text-anchor="middle" font-size="6.5" font-weight="800" fill="#fff" font-family="sans-serif">ZAD</text></svg>`;
  }
  window.UI = { cutleryArt, langCard, boxArt, barcode, EMBED, esc, money, icon, logo, leafMark, qr, pill, simTag, fmtTime, fmtDate, fmtDateTime, pct, methodLabel, stamps, rewardMessage, ordinal, toast, modal, closeModal, act, safely, download, csv };
})();
