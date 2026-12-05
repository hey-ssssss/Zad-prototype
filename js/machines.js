/* Machine 1 (container dispenser) and Machine 2 (return & sanitisation) touchscreen simulators.
 * Hardware (scanner, card reader, door sensors, washing unit) is simulated; every state change goes through ZAD. */
(function () {
  'use strict';
  const { esc, money, icon, qr, simTag, stamps } = UI;
  const VIEWS = (window.VIEWS = window.VIEWS || {});

  /* ---------- language ---------- */
  const TXT = {
    en: {
      tagline: 'Reusable Meals. A Cleaner Qatar.', orderTitle: 'Order Your Meal', orderSub: 'in a Reusable Container',
      start: 'Start order', scanExisting: 'Scan existing order', how: 'How it works', chooseTruck: 'Choose a food truck',
      chooseMeal: 'Choose your meal', back: 'Back', next: 'Continue', reusable: 'Reusable container', meals: 'Meals',
      packaging: 'Packaging', total: 'Total', payment: 'Payment', tapCard: 'Tap card / phone', cash: 'Cash',
      linkPhone: 'Scan your phone to collect a stamp', linked: 'Rewards linked', dispensing: 'Preparing your order',
      verifyQR: 'Payment confirmed', assign: 'Picking your fresh meal', release: 'Packing it in a clean Zad container', ready: 'Ready in the tray',
      prepTitle: 'Preparing your order', prepSub: 'Just a moment — we are heating your meal', gameTitle: 'Play while you wait!', gameHow: 'Tap 2 or more matching foods next to each other to pop them', gameScore: 'Score', prepMsgs: ['Picking your fresh meal', 'Heating it up 🔥', 'Packing it in a clean Zad container', 'Almost ready…'], prepSteps: ['Picked', 'Heated', 'Packed', 'Ready'],
      takeMeal: 'Your order is ready!', takeSub: 'Take it from the pick-up tray below', locked: 'Next order opens after pickup', tookIt: 'I took my meal', sensing: 'Tray sensor: waiting for you to take your meal', enjoy: 'Thank you — enjoy your meal!', enjoySub: 'Return the container to any Zad station for QAR 4 back.', collectFirst: 'Please take your meal from the tray first',
      thanks: 'Thank you!', orderNo: 'Order number', newOrder: 'New order', tray: 'Clean containers come out here',
      scanPhone: 'Scan Your Phone', payHere: 'Pay (Cash / Card)', returnTitle: 'Return Your Container', returnSub: 'Get your deposit back instantly',
      scanContainer: 'Scan container', instructions: 'Return instructions', insert: 'Insert container', returnHere: 'Return Used Container Here',
      step1: 'Return your used container', step2: 'We wash and sanitise it', step3: "It's reused for the next order",
      returnOk: 'Return successful!', refunded: 'refunded', congrats: 'Congratulations!', cleaning: 'Cleaning cycle', finish: 'Finish',
      wasteAvoided: 'Packaging waste avoided', scanOrderTitle: 'Scan your order QR', scanCTitle: 'Scan the QR on the lid',
      verify: 'Verify', cancel: 'Cancel', processing: 'Processing payment…', items: 'items', freeNext: 'Your sixth packaging use is free.',
      returnAnother: 'Return another', done: 'Done', cleanInside: 'clean containers in this machine',
      whatLike: 'What would you like?', swipe: 'Swipe ← → for more food', by: 'by', addItem: 'Add', cartEmpty: 'Tap a dish to add it',
      stampsTitle: 'Collect your stamps', noPhone: 'Type your mobile number — your stamps are saved on it, and we text you your receipt and stamps by SMS. No app needed.',
      orScan: 'Or scan your Zad app at the scanner', skip: 'Skip — pay as guest', yourCard: 'Your stamp card', newAcct: 'Welcome! Your stamp card is now on this number — updates come to you by SMS (simulated).',
      payCard: 'Tap card / phone', applePay: 'Apple Pay', refundTo: 'Your deposit refund goes back to this card', savedAcct: 'and the card is saved to your Zad account',
      help: 'Need help? 24/7 hotline', hq: 'Online · monitored by Zad HQ', advertise: 'Advertise here', adTap: 'Tap to book this screen',
      adTitle: 'Advertise on Zad screens', adSub: 'Your ad on this screen, seen by every customer who orders or returns a container.',
      adBiz: 'Business name', adMsg: 'Short ad message', adPhone: 'Contact number', adPlan: 'How long?', adPreview: 'Your ad preview', adLive: 'Your ad is live!',
      adLiveSub: 'It is now rotating on this screen. Our team will call you to add your logo.', pay: 'Pay', close: 'Close'
    },
    ar: {
      tagline: 'وجبات بعبوات قابلة لإعادة الاستخدام. قطر أنظف.', orderTitle: 'اطلب وجبتك', orderSub: 'في عبوة قابلة لإعادة الاستخدام',
      start: 'ابدأ الطلب', scanExisting: 'امسح طلبًا موجودًا', how: 'كيف يعمل', chooseTruck: 'اختر عربة طعام',
      chooseMeal: 'اختر وجبتك', back: 'رجوع', next: 'متابعة', reusable: 'عبوة قابلة لإعادة الاستخدام', meals: 'الوجبات',
      packaging: 'التغليف', total: 'الإجمالي', payment: 'الدفع', tapCard: 'المس البطاقة / الهاتف', cash: 'نقدًا',
      linkPhone: 'امسح هاتفك لتحصل على ختم', linked: 'تم ربط المكافآت', dispensing: 'جاري تجهيز طلبك',
      verifyQR: 'تم الدفع', assign: 'نختار وجبتك الطازجة', release: 'نعبيها في عبوة زاد نظيفة', ready: 'جاهزة في درج الاستلام',
      prepTitle: 'نجهّز طلبك', prepSub: 'لحظات من فضلك — قاعدين نسخّن وجبتك', gameTitle: 'العب لين يجهز أكلك!', gameHow: 'اضغط على أكلتين أو أكثر من نفس النوع جنب بعض عشان تفقعهم', gameScore: 'النقاط', prepMsgs: ['نختار وجبتك الطازجة', 'نسخّن وجبتك 🔥', 'نعبيها في عبوة زاد نظيفة', 'تقريبًا جاهزة…'], prepSteps: ['اختيار', 'تسخين', 'تعبئة', 'جاهز'],
      takeMeal: 'طلبك جاهز! استلمه', takeSub: 'خذه من درج الاستلام تحت', locked: 'الطلب الجاي بعد ما تاخذ طلبك', tookIt: 'أخذت طلبي', sensing: 'حساس الدرج: ينتظرك تاخذ طلبك', enjoy: 'بالعافية! وشكرًا لك', enjoySub: 'رجّع العبوة لأي محطة زاد واسترد ٤ ريال.', collectFirst: 'خذ طلبك من الدرج أول',
      thanks: 'شكرًا لك!', orderNo: 'رقم الطلب', newOrder: 'طلب جديد', tray: 'تخرج العبوات النظيفة من هنا',
      scanPhone: 'امسح هاتفك', payHere: 'ادفع (نقدًا / بطاقة)', returnTitle: 'أرجع عبوتك', returnSub: 'استرد التأمين فورًا',
      scanContainer: 'امسح العبوة', instructions: 'تعليمات الإرجاع', insert: 'أدخل العبوة', returnHere: 'أرجع العبوة المستعملة هنا',
      step1: 'أرجع عبوتك المستعملة', step2: 'نغسلها ونعقّمها', step3: 'يُعاد استخدامها للطلب التالي',
      returnOk: 'تم الإرجاع بنجاح!', refunded: 'تم استرداد', congrats: 'مبروك!', cleaning: 'دورة التنظيف', finish: 'إنهاء',
      wasteAvoided: 'نفايات تغليف تم تجنبها', scanOrderTitle: 'امسح رمز طلبك', scanCTitle: 'امسح الرمز على الغطاء',
      verify: 'تحقق', cancel: 'إلغاء', processing: 'جارٍ معالجة الدفع…', items: 'أصناف', freeNext: 'استخدامك السادس للتغليف مجاني.',
      returnAnother: 'إرجاع عبوة أخرى', done: 'تم', cleanInside: 'عبوة نظيفة في هذا الجهاز',
      whatLike: 'شو تبي تاكل؟', swipe: 'اسحب ← → لأكل أكثر', by: 'من', addItem: 'أضف', cartEmpty: 'اضغط على الطبق لإضافته',
      stampsTitle: 'اجمع أختامك', noPhone: 'اكتب رقم جوالك — الأختام تنحفظ على رقمك، ونرسل لك الفاتورة والأختام برسالة SMS. بدون أي تطبيق.',
      orScan: 'أو امسح تطبيق زاد عند الماسح', skip: 'تخطَّ — ادفع كزائر', yourCard: 'بطاقة أختامك', newAcct: 'أهلًا! بطاقة أختامك صارت على هالرقم — والتحديثات توصلك برسالة SMS (محاكاة).',
      payCard: 'المس البطاقة / الهاتف', applePay: 'Apple Pay', refundTo: 'يرجع لك التأمين على نفس هذه البطاقة', savedAcct: 'وتنحفظ البطاقة في حسابك في زاد',
      help: 'تحتاج مساعدة؟ الخط الساخن ٢٤/٧', hq: 'متصل · تحت مراقبة مركز زاد', advertise: 'أعلن هنا', adTap: 'اضغط لحجز هذه الشاشة',
      adTitle: 'أعلن على شاشات زاد', adSub: 'إعلانك على هذه الشاشة، يشوفه كل زبون يطلب أو يرجّع عبوة.',
      adBiz: 'اسم النشاط', adMsg: 'نص الإعلان (قصير)', adPhone: 'رقم التواصل', adPlan: 'المدة', adPreview: 'معاينة إعلانك', adLive: 'إعلانك صار شغّال!',
      adLiveSub: 'إعلانك الحين يدور على هذه الشاشة. فريقنا بيتصل فيك لإضافة الشعار.', pay: 'ادفع', close: 'إغلاق'
    }
  };
  let lang = 'en';
  try { lang = localStorage.getItem('zad_kiosk_lang') === 'ar' ? 'ar' : 'en'; } catch (e) { /* ignore */ }
  const t = (k) => (TXT[lang] && TXT[lang][k]) || TXT.en[k] || k;
  const dir = () => (lang === 'ar' ? 'rtl' : 'ltr');
  const langSwitch = () => `<div class="lang-switch"><button class="${lang === 'en' ? 'on' : ''}" data-act="kLang" data-l="en">English</button><button class="${lang === 'ar' ? 'on' : ''} ar" data-act="kLang" data-l="ar">عربي</button></div>`;

  let timer = null;
  const later = (ms, fn) => { clearTimeout(timer); timer = setTimeout(() => UI.safely(fn), ms); };
  let prepTimer = null;
  const stopTimer = () => { clearTimeout(timer); clearInterval(prepTimer); prepTimer = null; };

  function machinePicker(type, current, key) {
    const ms = ZAD.db.machines.filter((m) => m.type === type);
    return `<div class="machine-picker"><span class="muted">Simulating</span>
      <select data-change="${key}" aria-label="Which machine">${ms.map((m) => `<option value="${m.id}" ${m.id === current ? 'selected' : ''}>${esc(m.name)}${m.status !== 'ONLINE' ? ' (maintenance)' : ''}</option>`).join('')}</select>
      ${simTag('Simulated hardware')}</div>`;
  }

  function screenHead(right) {
    return `<div class="scr-head">${UI.logo({ size: 26 })}<div class="ttl">${right || ''}</div></div>`;
  }

  const checklist = (steps, at) => `<ol class="checklist">${steps.map((s, i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}"><span class="st">${i < at ? '✓' : i === at ? '' : i + 1}</span><span>${esc(s.label)}</span>${s.reading && i < at ? `<span class="rd">${esc(s.reading)}</span>` : ''}</li>`).join('')}</ol>`;

  /* ================================================================
   * MACHINE 1 — Smart container dispenser
   * ================================================================ */
  const K1 = { machineId: 'M1-KAT', screen: 'welcome', truckId: null, cart: {}, reusable: true, linkedUserId: null, method: null, orderId: null, orderIds: [], step: 0, error: null, scan: '', cat: 0, slide: '', payStep: 'phone', phoneInput: '', newAcct: false, ad: null };
  try { const saved = localStorage.getItem('zad_k1_machine'); if (saved) K1.machineId = saved; } catch (e) { /* ignore */ }
  const k1Reset = () => Object.assign(K1, { screen: 'welcome', truckId: null, cart: {}, reusable: true, linkedUserId: null, method: null, orderId: null, orderIds: [], step: 0, error: null, scan: '', cat: 0, slide: '', payStep: 'phone', phoneInput: '', newAcct: false, ad: null });
  const k1Items = () => Object.entries(K1.cart).filter(([, q]) => q > 0).map(([menuItemId, qty]) => ({ menuItemId, qty }));
  const go1 = (screen, patch) => { Object.assign(K1, patch || {}, { screen }); APP.rerender(); };

  const DISPENSE_STEPS = () => [{ label: t('verifyQR') }, { label: t('assign') }, { label: t('release') }, { label: t('ready') }];

  function k1RunDispense(input) {
    go1('dispense', { step: 0, error: null });
    later(900, () => {
      const v = ZAD.checkOrderForDispense(input);
      if (!v.ok) return go1('error', { error: v.reason });
      if (v.order.dispenserId !== K1.machineId) return go1('error', { error: `${v.order.code} is for ${ZAD.truck(v.order.truckId).name}, served by the ${ZAD.machine(v.order.dispenserId).short} dispenser. Please scan it there.` });
      K1.orderId = v.order.id;
      go1('dispense', { step: 1 });
      later(900, () => {
        go1('dispense', { step: 2 });
        later(1200, () => {
          try { ZAD.dispense(input, K1.machineId); } catch (e) { return go1('error', { error: e.message }); }
          go1('dispense', { step: 3 });
          later(900, () => k1Ready());
        });
      });
    });
  }

  UI.act({
    kLang(el) { lang = el.dataset.l === 'ar' ? 'ar' : 'en'; try { localStorage.setItem('zad_kiosk_lang', lang); } catch (e) { /* ignore */ } APP.rerender(); },
    k1Machine(el) { K1.machineId = el.value; try { localStorage.setItem('zad_k1_machine', el.value); } catch (e) { /* ignore */ } k1Reset(); stopTimer(); APP.rerender(); },
    k1Go(el) { stopTimer(); go1(el.dataset.to, el.dataset.to === 'welcome' ? { error: null } : null); },
    k1Home() { if (K1.screen === 'done') throw new Error(t('collectFirst')); stopTimer(); k1Reset(); APP.rerender(); },
    k1Collect() { k1Collect(); },
    k1Truck(el) { if (K1.truckId !== el.dataset.id) K1.cart = {}; go1('menu', { truckId: el.dataset.id }); },
    k1Add(el) {
      const st = ZAD.stockOf(STATION_M1, el.dataset.id);
      if (st && (K1.cart[el.dataset.id] || 0) >= st.qty) throw new Error(lang === 'ar' ? 'ما باقي أكثر من هذا الصنف في المكينة' : 'No more of this dish left in the machine');
      K1.cart[el.dataset.id] = (K1.cart[el.dataset.id] || 0) + 1; APP.rerender();
    },
    k1Dec(el) { K1.cart[el.dataset.id] = Math.max(0, (K1.cart[el.dataset.id] || 0) - 1); APP.rerender(); },
    k1Reusable() { K1.reusable = !K1.reusable; APP.rerender(); },
    k1ToPay() { if (!k1Items().length) throw new Error('Choose at least one meal'); go1('pay', { payStep: K1.linkedUserId ? 'stamps' : 'phone' }); },
    k1LinkPhone() {
      const inShowcase = window.KIOSK && window.KIOSK.showcase;
      if (inShowcase && ST.mode === 'return') { stopTimer(); k2Reset(); ST.mode = 'order'; }
      if (!['menu', 'pay', 'trucks', 'welcome', 'food'].includes(K1.screen)) return;
      const phoneUser = inShowcase ? ZAD.currentUser() : null;
      if (phoneUser) { // Machine + Phone screen: the scanner reads the phone next to it
        K1.linkedUserId = phoneUser.id;
        if (K1.screen === 'welcome') K1.screen = 'food';
        if (K1.screen === 'pay') K1.payStep = 'stamps';
        UI.toast(`Phone scanned · rewards linked to ${phoneUser.name}`);
        APP.rerender();
        return;
      }
      const users = ZAD.db.users.filter((u) => u.role === 'customer');
      UI.modal(`<h3>${icon.phone.replace('<svg', '<svg style="width:22px;height:22px"')} Simulate scanning a phone</h3>
        <p class="small muted">In the real machine the customer scans the QR in their Zad app. Pick whose phone is scanned:</p>
        <div class="pick-list">${users.map((u) => { const a = ZAD.loyalty(u.id); return `<button data-act="k1Link" data-id="${u.id}"><span class="avatar">${esc(u.name[0])}</span><span style="flex:1"><b>${esc(u.name)}</b><br><span class="small muted">${a.stamps}/${ZAD.db.config.rewardAfter} stamps</span></span></button>`; }).join('')}
        <button data-act="k1Link" data-id=""><span class="avatar" style="background:#999">?</span><span>Continue as guest (no stamps)</span></button></div>`);
    },
    k1Link(el) { UI.closeModal(); K1.linkedUserId = el.dataset.id || null; UI.toast(K1.linkedUserId ? `Rewards linked: ${ZAD.user(K1.linkedUserId).name}` : 'Guest order — deposit still refundable'); if (K1.screen === 'welcome') K1.screen = 'food'; if (K1.screen === 'pay') K1.payStep = K1.linkedUserId ? 'stamps' : 'card'; APP.rerender(); },
    k1Pay(el) { k1DoPay(el.dataset.m || 'card'); },
    k1Scan(data) { const v = String(data.code || '').trim(); if (!v) throw new Error('Type or scan an order number'); k1RunDispense(v); },
    k1PickOrder(el) { k1RunDispense(el.dataset.payload); }
  });

  // the cart can mix food from several trucks: one order per truck, paid in one go
  function k1Groups() {
    const by = {};
    k1Items().forEach((it) => { const m = ZAD.db.menu.find((x) => x.id === it.menuItemId); if (m) (by[m.truckId] = by[m.truckId] || []).push(it); });
    return Object.entries(by).map(([truckId, items]) => ({ truckId, items }));
  }
  function k1Quote() {
    const qs = k1Groups().map((g) => ZAD.quote({ userId: K1.linkedUserId, truckId: g.truckId, items: g.items, reusable: K1.reusable }));
    const containers = qs.reduce((s, q) => s + q.containerCount, 0);
    const a = K1.linkedUserId ? ZAD.loyalty(K1.linkedUserId) : null;
    let st = a ? a.stamps : 0; let free = 0;
    if (a) for (let i = 0; i < containers; i++) { if (st >= ZAD.db.config.rewardAfter) { free++; st = 0; } else st++; }
    const boxes = {};
    qs.forEach((q) => Object.entries(q.boxes || {}).forEach(([k, n]) => { boxes[k] = (boxes[k] || 0) + n; }));
    return { qs, boxes, lines: qs.flatMap((q) => q.lines), meals: qs.reduce((s, q) => s + q.mealSubtotal, 0), packaging: qs.reduce((s, q) => s + q.packagingFee, 0), total: qs.reduce((s, q) => s + q.total, 0), containers, free };
  }
  // the meal is picked, heated and packed while the customer watches the percentage climb
  // long enough for a few rounds of the mini-game; the guided tour runs it faster
  const prepMs = () => (window.SHOWCASE && window.SHOWCASE.presenting ? 16000 : 32000);
  let PREP_MS = 32000;
  function k1Prepare(withBox) {
    stopTimer();
    PREP_MS = prepMs();
    K1.pct = 0; K1.prepAt = Date.now(); gNew();
    go1('prep', { step: 0 });
    let packed = false;
    prepTimer = setInterval(() => UI.safely(() => {
      const pct = Math.min(100, Math.round(((Date.now() - K1.prepAt) / PREP_MS) * 100));
      K1.pct = pct;
      const stage = pct >= 85 ? 3 : pct >= 55 ? 2 : pct >= 25 ? 1 : 0;
      if (!packed && pct >= 60) {
        packed = true;
        try { withBox.forEach((o) => ZAD.dispense(`ZAD|${o.code}|${o.token}`, K1.machineId)); } catch (e) { stopTimer(); return go1('error', { error: e.message }); }
      }
      if (pct >= 100) { clearInterval(prepTimer); prepTimer = null; return k1Ready(); }
      if (stage !== K1.step) { K1.step = stage; APP.rerender(); return; }
      const n = document.querySelector('.prep-num'); if (n) n.textContent = pct + '%';
      const r = document.querySelector('.prep-ring .val'); if (r) r.style.strokeDashoffset = String(PREP_C * (1 - pct / 100));
    }), 120);
  }
  const PREP_C = 2 * Math.PI * 70;
  /* ---------- "Food Pop": a tiny game on the screen while the meal heats ---------- */
  const G_ITEMS = ['🍔', '🍕', '🥗', '🍩', '🍉'];
  const GW = 7; const GH = 5;
  const gRand = () => Math.floor(Math.random() * G_ITEMS.length);
  function gNew() { K1.game = { cells: Array.from({ length: GW * GH }, gRand), score: 0, fresh: [], last: 0, combo: '' }; gEnsureMove(); }
  function gGroup(i) {
    const g = K1.game; const v = g.cells[i]; const seen = new Set([i]); const st = [i];
    while (st.length) {
      const k = st.pop(); const x = k % GW; const y = Math.floor(k / GW);
      [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(([a, b]) => {
        if (a < 0 || b < 0 || a >= GW || b >= GH) return;
        const j = b * GW + a;
        if (!seen.has(j) && g.cells[j] === v) { seen.add(j); st.push(j); }
      });
    }
    return [...seen];
  }
  function gEnsureMove() {
    const g = K1.game;
    for (let i = 0; i < g.cells.length; i++) if (gGroup(i).length > 1) return;
    g.cells = Array.from({ length: GW * GH }, gRand); gEnsureMove();
  }
  function gPop(i) {
    const g = K1.game; if (!g) return false;
    const grp = gGroup(i);
    if (grp.length < 2) return false;
    grp.forEach((k) => { g.cells[k] = null; });
    g.fresh = [];
    for (let x = 0; x < GW; x++) {
      const col = []; for (let y = GH - 1; y >= 0; y--) { const v = g.cells[y * GW + x]; if (v !== null) col.push(v); }
      for (let y = GH - 1, n = 0; y >= 0; y--, n++) {
        const k = y * GW + x;
        if (n < col.length) g.cells[k] = col[n]; else { g.cells[k] = gRand(); g.fresh.push(k); }
      }
    }
    const pts = grp.length * (grp.length - 1) * 5;
    g.score += pts; g.last = pts;
    g.combo = grp.length >= 6 ? (lang === 'ar' ? 'رهيب! 🔥' : 'Amazing! 🔥') : grp.length >= 4 ? (lang === 'ar' ? 'حلو! ✨' : 'Nice! ✨') : '';
    gEnsureMove();
    return true;
  }
  // for the guided tour: pop the biggest group
  function gAutoTap() {
    const g = K1.game; if (!g || K1.screen !== 'prep') return;
    let best = -1; let size = 1;
    for (let i = 0; i < g.cells.length; i++) { const n = gGroup(i).length; if (n > size) { size = n; best = i; } }
    if (best >= 0 && gPop(best)) APP.rerender();
  }
  UI.act({ gTap(el) { if (K1.screen !== 'prep') return; if (gPop(Number(el.dataset.i))) APP.rerender(); else { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } } });

  function prepScreen() {
    const pct = K1.pct || 0;
    const msgs = t('prepMsgs');
    const g = K1.game || (gNew(), K1.game);
    return {
      head: screenHead(t('prepTitle')),
      body: `<div class="prep game-on">
        <div class="prep-top">
          <div class="prep-ring sm"><svg viewBox="0 0 160 160"><circle cx="80" cy="80" r="70" class="bg"/><circle cx="80" cy="80" r="70" class="val" style="stroke-dasharray:${PREP_C};stroke-dashoffset:${PREP_C * (1 - pct / 100)}"/></svg>
            <div class="prep-mid"><b class="prep-num">${pct}%</b></div></div>
          <div class="prep-txt"><b>${msgs[K1.step] || msgs[0]}</b><span>${t('prepSub')}</span></div>
        </div>
        <div class="game">
          <div class="game-head"><b>🎮 ${t('gameTitle')}</b><span class="game-score">${t('gameScore')}: <b>${g.score}</b>${g.combo ? ` <i class="game-combo">${g.combo}</i>` : ''}</span></div>
          <div class="game-board" dir="ltr" style="grid-template-columns:repeat(${GW},1fr)">${g.cells.map((v, i) => `<button class="gc c${v} ${g.fresh.includes(i) ? 'fresh' : ''}" data-act="gTap" data-i="${i}" aria-label="${G_ITEMS[v]}">${G_ITEMS[v]}</button>`).join('')}</div>
          <div class="game-how">${t('gameHow')}</div>
        </div>
      </div>`
    };
  }
  // meal in the tray: the tray sensor waits for the customer to lift it out (simulated a few seconds later)
  function k1Ready() {
    go1('done', { step: 4 });
    if (window.SHOWCASE && window.SHOWCASE.presenting) return; // the presentation decides when the meal is taken
    later(8000, () => k1Collect());
  }
  // the tray sensor sees the meal taken: the orders are complete and the station opens again
  function k1Collect() {
    if (K1.screen !== 'done') return;
    (K1.orderIds && K1.orderIds.length ? K1.orderIds : [K1.orderId]).forEach((id) => {
      const o = id && ZAD.order(id);
      if (!o || o.status === 'CANCELLED' || o.status === 'COMPLETED') return;
      ['ACCEPTED', 'PREPARING', 'READY', 'COMPLETED'].forEach((st) => { try { ZAD.setOrderStatus(o.id, st); } catch (e) { /* already past this step */ } });
    });
    go1('bye');
    later(5500, () => { if (K1.screen === 'bye') { k1Reset(); APP.rerender(); } });
  }
  function k1DoPay(method) {
      if (K1.screen !== 'pay') return;
      go1('processing', { method });
      later(1300, () => {
        const orders = [];
        try { k1Groups().forEach((g) => orders.push(ZAD.placeOrder({ userId: K1.linkedUserId, truckId: g.truckId, items: g.items, reusable: K1.reusable, channel: 'kiosk', method }))); }
        catch (e) { return go1('error', { error: e.message }); }
        if (K1.linkedUserId) ZAD.setCardOnFile(K1.linkedUserId, method === 'apple_pay' ? 'Apple Pay' : `Visa •• ${String(1000 + Math.floor(Math.random() * 9000))}`);
        K1.orderIds = orders.map((o) => o.id);
        const withBox = orders.filter((o) => o.containerCount);
        K1.orderId = (withBox[0] || orders[0]).id;
        k1Prepare(withBox);
      });
  }

  /* ---------- the food menu on the station screen: swipe between kinds of food ---------- */
  const GROUPS = [
    ['Burgers', 'Burgers', 'برجر', '🍔'], ['Pizza', 'Pizza', 'بيتزا', '🍕'], ['Pasta', 'Pasta', 'باستا', '🍝'],
    ['Shawarma', 'Shawarma & Wraps', 'شاورما', '🌯'], ['Rice', 'Rice & Machboos', 'رز ومجبوس', '🍛'], ['Grills', 'Grills & Sandwiches', 'مشاوي وسندويشات', '🍢'],
    ['Seafood', 'Seafood', 'مأكولات بحرية', '🐟'], ['Salads', 'Salads & Bowls', 'سلطات', '🥗'], ['Breakfast', 'Breakfast', 'فطور', '🍳'],
    ['Sweets', 'Sweets', 'حلويات', '🍰'], ['Fruit', 'Fruit & Juice', 'فواكه وعصائر', '🍉'], ['Drinks', 'Drinks', 'مشروبات', '☕']
  ];
  const AR_NAMES = {
    'Classic Smash Burger': 'برجر سماش كلاسيك', 'Crispy Chicken Burger': 'برجر دجاج مقرمش', 'Halloumi Burger': 'برجر حلوم', 'Za’atar Fries': 'بطاطس بالزعتر',
    'Margherita': 'بيتزا مارغريتا', 'Chicken Tikka Pizza': 'بيتزا دجاج تكا', 'Veggie Supreme': 'بيتزا خضار', 'Zaatar Manakish': 'مناقيش زعتر',
    'Penne Arrabbiata': 'بيني أرابياتا', 'Spiced Chicken Pasta': 'باستا دجاج بالبهارات', 'Mac & Cheese': 'ماك آند تشيز', 'Pesto Penne': 'بيني بيستو',
    'Chicken Shawarma Wrap': 'شاورما دجاج', 'Beef Shawarma Plate': 'صحن شاورما لحم', 'Falafel Wrap': 'لفة فلافل', 'Hummus & Bread': 'حمص وخبز',
    'Chicken Machboos': 'مجبوس دجاج', 'Lamb Biryani': 'برياني لحم', 'Fish Machboos': 'مجبوس سمك', 'Harees': 'هريس',
    'Mixed Grill Plate': 'مشاوي مشكّلة', 'Shish Tawook': 'شيش طاووق', 'Club Sandwich': 'كلوب ساندويش', 'Halloumi Sandwich': 'ساندويش حلوم',
    'Fish & Chips': 'سمك وبطاطس', 'Shrimp Rice Bowl': 'رز بالروبيان', 'Calamari': 'كاليماري', 'Grilled Salmon Bowl': 'سلمون مشوي',
    'Grilled Chicken Salad': 'سلطة دجاج مشوي', 'Fattoush': 'فتوش', 'Caesar Salad': 'سلطة سيزر', 'Acai Bowl': 'آساي بول',
    'Shakshuka': 'شكشوكة', 'Balaleet': 'بلاليط', 'Pancake Stack': 'بان كيك', 'Foul Medames': 'فول مدمس',
    'Chocolate Fudge Cake': 'كيكة شوكولاتة', 'Tiramisu': 'تيراميسو', 'Luqaimat': 'لقيمات', 'Kunafa': 'كنافة',
    'Mixed Fruit Cup': 'كوب فواكه مشكّلة', 'Mango Sticky Bowl': 'صحن مانجو', 'Fresh Orange Juice': 'عصير برتقال طازج', 'Avocado Shake': 'شيك أفوكادو',
    'Karak Tea': 'شاي كرك', 'Spanish Latte': 'سبانش لاتيه', 'Fresh Lemon Mint': 'ليمون ونعناع', 'Water': 'ماء'
  };
  const boxName = (k) => { const b = ZAD.BOX_TYPES[k] || ZAD.BOX_TYPES.rect; return lang === 'ar' ? b.ar : b.en; };
  const itemName = (m) => (lang === 'ar' && AR_NAMES[m.name]) || m.name;
  const stationItems = () => ZAD.db.menu.filter((x) => { const tr = ZAD.truck(x.truckId); return x.available && tr && tr.active && tr.dispenserId === STATION_M1; });
  const groupsHere = () => { const items = stationItems(); return GROUPS.filter((g) => items.some((x) => x.category === g[0])); };
  const HOTLINE = '800 9232';
  const digits = (s) => String(s || '').replace(/\D/g, '');
  const fmtPhone = (d) => { d = digits(d).slice(0, 8); return (d.slice(0, 4) + (d.length > 4 ? ' ' + d.slice(4) : '')) || ''; };

  function shiftCat(delta) {
    const n = groupsHere().length;
    if (!n) return;
    K1.cat = (K1.cat + delta + n) % n;
    K1.slide = delta > 0 ? 'from-next' : 'from-prev';
    APP.rerender();
    setTimeout(() => { K1.slide = ''; }, 50);
  }

  // swipe (finger or mouse drag) on the food area moves to the next / previous kind of food
  (function swipe() {
    let x0 = null; let y0 = 0; let swiped = false;
    document.addEventListener('pointerdown', (e) => { const el = e.target.closest && e.target.closest('[data-swipe]'); if (!el) return; x0 = e.clientX; y0 = e.clientY; swiped = false; });
    document.addEventListener('pointerup', (e) => {
      if (x0 == null) return;
      const dx = e.clientX - x0; const dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { swiped = true; setTimeout(() => { swiped = false; }, 60); shiftCat((dx < 0 ? 1 : -1) * (lang === 'ar' ? -1 : 1)); }
    });
    window.addEventListener('click', (e) => { if (swiped) { swiped = false; e.stopPropagation(); e.preventDefault(); } }, true);
  })();

  function stampCard(userId, withNext) {
    const a = ZAD.loyalty(userId);
    const need = ZAD.db.config.rewardAfter;
    const next = a.stamps >= need ? need + 1 : a.stamps + 1;
    const ar = lang === 'ar';
    const msg = a.stamps >= need
      ? (ar ? `🎁 هذه الوجبة تغليفها مجاني — يرجع لك ${money(ZAD.db.config.packagingFee)} كاملة عند الإرجاع.` : `🎁 This meal's packaging is free — you get the full ${money(ZAD.db.config.packagingFee)} back on return.`)
      : (ar ? `عندك ${a.stamps} من ${need} أختام. أرجع عبوة هذه الوجبة وتاخذ الختم رقم ${a.stamps + 1}${need - a.stamps - 1 > 0 ? ` — باقي ${need - a.stamps - 1} وبعدها السادسة مجانية` : ' — والمرة الجاية مجانية!'}.`
        : `You have ${a.stamps} of ${need} stamps. Return this meal's container for stamp ${a.stamps + 1}${need - a.stamps - 1 > 0 ? ` — ${need - a.stamps - 1} more and your 6th is free` : ' — and the next one is free!'}.`);
    return `<div class="stack" style="gap:8px;align-items:center">${stamps(a.stamps, { labels: false, next: withNext ? next : 0 })}<div class="small center" style="max-width:420px">${msg}</div></div>`;
  }

  UI.act({
    k1Cat(el) { const i = Number(el.dataset.i); K1.slide = i > K1.cat ? 'from-next' : 'from-prev'; K1.cat = i; APP.rerender(); },
    k1Prev() { shiftCat(lang === 'ar' ? 1 : -1); },
    k1Next() { shiftCat(lang === 'ar' ? -1 : 1); },
    k1Key(el) { if (el.dataset.d === 'del') K1.phoneInput = K1.phoneInput.slice(0, -1); else if (K1.phoneInput.length < 8) K1.phoneInput += el.dataset.d; APP.rerender(); },
    k1PhoneGo() {
      const d = digits(K1.phoneInput);
      if (d.length !== 8) throw new Error(lang === 'ar' ? 'اكتب رقم جوال من ٨ أرقام' : 'Enter an 8-digit mobile number');
      let u = ZAD.findUserByPhone(d); let created = false;
      if (!u) { u = ZAD.createUser({ name: `Zad customer ••${d.slice(-2)}`, phone: d }); created = true; }
      Object.assign(K1, { linkedUserId: u.id, newAcct: created, payStep: 'stamps' });
      APP.rerender();
    },
    k1PhoneSkip() { Object.assign(K1, { linkedUserId: null, payStep: 'card' }); APP.rerender(); },
    k1PayStep(el) { K1.payStep = el.dataset.s; APP.rerender(); },
    adStart() {
      if (K1.screen === 'done' && ST.mode === 'order') throw new Error(t('collectFirst'));
      stopTimer();
      if (ST.mode === 'return') { k2Reset(); ST.mode = 'order'; }
      Object.assign(K1, { screen: 'ad', ad: { step: 'form', plan: 'month', business: '', message: '', phone: '' } });
      if (window.SHOWCASE) { window.SHOWCASE.zoom(true); if (window.SHOWCASE.openApp) window.SHOWCASE.openApp('biz', '#/biz-ads'); }
      APP.rerender();
    },
    adForm(data) {
      const ad = K1.ad; Object.assign(ad, { business: String(data.business || '').trim(), message: String(data.message || '').trim(), phone: digits(data.phone), plan: data.plan || 'month' });
      if (ad.business.length < 2) throw new Error(t('adBiz'));
      if (ad.message.length < 4) throw new Error(t('adMsg'));
      if (ad.phone.length !== 8) throw new Error(lang === 'ar' ? 'رقم التواصل لازم ٨ أرقام' : 'Contact number must be 8 digits');
      ad.step = 'pay'; APP.rerender();
    },
    adBack() { K1.ad.step = 'form'; APP.rerender(); },
    adPay() {
      const ad = K1.ad; ad.step = 'paying'; APP.rerender();
      later(1200, () => { try { ZAD.addAd({ business: ad.business, message: ad.message, phone: ad.phone, plan: ad.plan, machineId: STATION_M1 }); ad.step = 'live'; } catch (e) { K1.error = e.message; K1.screen = 'error'; } APP.rerender(); });
    }
  });

  function boxesScreen() {
    const ar = lang === 'ar';
    return {
      head: screenHead(ar ? 'صحون زاد' : 'Zad containers'),
      body: `<p class="muted center" style="margin:0">${ar ? 'ثلاث عبوات ستانلس ستيل — كل طبق ينقدم في العبوة المناسبة له.' : 'Three stainless-steel containers — every dish is served in the one that suits it.'}</p>
        <div class="box-cards">${['rect', 'bowl', 'mini'].map((k) => { const b = ZAD.BOX_TYPES[k]; return `<div class="box-card">${UI.boxArt(k, 120)}<b>${ar ? b.ar : b.en}</b><span class="tiny muted">${b.size} · ${ar ? 'ستانلس ستيل' : 'stainless steel'}</span><span class="small">${ar ? b.forAr : b.forEn}</span></div>`; }).join('')}</div>
        <p class="tiny muted center" style="margin:0">${ar ? 'كل عبوة محفور تحتها باركود ورقم تسلسلي بالليزر.' : 'Every container has a barcode and serial number laser-engraved underneath.'}</p>`,
      foot: `<button class="btn btn-ghost" data-act="k1Home">${icon.arrowL} ${t('back')}</button><span class="spacer"></span><button class="btn btn-primary btn-lg" data-act="stOrder">${icon.cart} ${t('start')}</button>`
    };
  }

  function foodScreen() {
    const gs = groupsHere();
    if (K1.cat >= gs.length) K1.cat = 0;
    const g = gs[K1.cat];
    const items = stationItems().filter((x) => x.category === g[0]);
    const trucks = [...new Set(items.map((x) => x.truckId))].map((id) => ZAD.truck(id));
    const n = k1Items().reduce((s, x) => s + x.qty, 0);
    let q = null; try { q = n ? k1Quote() : null; } catch (e) { q = null; }
    const ar = lang === 'ar';
    return {
      head: screenHead(t('whatLike')),
      body: `<div class="cat-chips">${gs.map((x, i) => `<button class="${i === K1.cat ? 'on' : ''}" data-act="k1Cat" data-i="${i}">${x[3]} ${ar ? x[2] : x[1]}</button>`).join('')}</div>
        <div class="food-swipe" data-swipe="1">
          <button class="sw-arrow prev" data-act="k1Prev" aria-label="Previous">‹</button>
          <div class="food-slide ${K1.slide}">
            <div class="food-cat"><span class="big">${g[3]}</span><div><b>${ar ? g[2] : g[1]}</b><span class="small muted">${t('by')} ${trucks.map((x) => esc(x.name)).join(' · ')}</span></div></div>
            <div class="food-grid">${items.map((x) => { const qn = K1.cart[x.id] || 0; const st = ZAD.stockOf(STATION_M1, x.id); const out = st && st.qty === 0; const left = st && st.qty > 0 && st.qty <= 3 ? st.qty : 0; return `<div class="food-tile ${qn ? 'sel' : ''} ${out ? 'out' : ''}" ${out ? '' : `data-act="k1Add" data-id="${x.id}" role="button" tabindex="0"`}>
              ${out ? `<span class="so-tag">${ar ? 'نفد' : 'Sold out'}</span>` : left ? `<span class="so-tag low">${ar ? `باقي ${left}` : `${left} left`}</span>` : ''}
              <span class="em">${esc(x.emoji)}</span><b>${esc(itemName(x))}</b><span class="price">${money(x.price)}</span>
              ${x.needsContainer ? `<span class="box-tag">${UI.boxArt(ZAD.itemBox(x), 24)}${boxName(ZAD.itemBox(x))}</span>` : `<span class="box-tag">🥤 ${ar ? 'كوب يُرجع' : 'Returnable cup'}</span>`}
              ${qn ? `<span class="qty-pill"><button data-act="k1Dec" data-id="${x.id}" aria-label="Remove one">−</button><b>${qn}</b><span>+</span></span>` : `<span class="add">+ ${t('addItem')}</span>`}</div>`; }).join('')}</div>
          </div>
          <button class="sw-arrow next" data-act="k1Next" aria-label="Next">›</button>
        </div>
        <div class="sw-dots">${gs.map((_, i) => `<i class="${i === K1.cat ? 'on' : ''}"></i>`).join('')}<span class="tiny muted">${t('swipe')}</span></div>`,
      foot: `<button class="btn btn-ghost" data-act="k1Home">${icon.arrowL} ${t('back')}</button><span class="spacer"></span>
        ${q ? `<span class="small"><b>${n}</b> ${t('items')} · <b>${money(q.total)}</b></span>` : `<span class="small muted">${t('cartEmpty')}</span>`}
        <button class="btn btn-primary btn-lg" data-act="k1ToPay" ${n ? '' : 'disabled'}>${t('next')} ${icon.arrowR}</button>`
    };
  }

  function payScreen() {
    const ar = lang === 'ar';
    const q = k1Quote();
    const u = K1.linkedUserId ? ZAD.user(K1.linkedUserId) : null;
    if (K1.payStep === 'phone' && !u) {
      const d = digits(K1.phoneInput);
      return {
        head: screenHead(t('stampsTitle')),
        body: `<div class="pay-phone">
            <div class="stack" style="gap:10px">
              <p style="margin:0">${t('noPhone')}</p>
              <div class="phone-input"><span class="cc">🇶🇦 +974</span><span class="num mono">${d ? fmtPhone(d) : '<span class="ph">5XXX XXXX</span>'}</span></div>
              <button class="btn btn-primary btn-lg" data-act="k1PhoneGo" ${d.length === 8 ? '' : 'disabled'}>${t('next')} ${icon.arrowR}</button>
            </div>
            <div class="keypad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].map((k) => k === 'ok' ? `<button class="ok" data-act="k1PhoneGo" ${d.length === 8 ? '' : 'disabled'}>✓</button>` : `<button data-act="k1Key" data-d="${k}">${k === 'del' ? '⌫' : k}</button>`).join('')}</div>
          </div>`,
        foot: `<button class="btn btn-ghost" data-act="k1Go" data-to="food">${icon.arrowL} ${t('back')}</button><span class="spacer"></span><button class="btn btn-ghost" data-act="k1PhoneSkip">${t('skip')}</button>`
      };
    }
    if (K1.payStep === 'stamps' && u) {
      return {
        head: screenHead(t('yourCard')),
        body: `<div class="center stack" style="margin:auto 0;gap:12px">
            <div><b style="font-size:1.2rem">${ar ? 'أهلًا' : 'Hello'} ${esc(u.name.replace(/\s*\(.*\)$/, ''))}</b><div class="small muted mono" dir="ltr">+974 ${u.phone ? `${u.phone.slice(0, 2)}•• ••${u.phone.slice(-2)}` : ''}</div></div>
            ${K1.newAcct ? `<div class="notice info" style="text-align:start">${icon.phone}<span>${t('newAcct')}</span></div>` : ''}
            ${stampCard(u.id, true)}
          </div>`,
        foot: `<button class="btn btn-ghost" data-act="k1PayStep" data-s="phone">${icon.arrowL} ${t('back')}</button><span class="spacer"></span><button class="btn btn-primary btn-lg" data-act="k1PayStep" data-s="card">${t('payment')} · ${money(q.total)} ${icon.arrowR}</button>`
      };
    }
    return {
      head: screenHead(t('payment')),
      body: `<div class="card" style="padding:12px 16px">
          ${q.lines.map((l) => { const m = ZAD.db.menu.find((x) => x.id === l.menuItemId); return `<div class="summary-line"><span>${l.qty} × ${esc(l.emoji)} ${esc(m ? itemName(m) : l.name)}</span><span>${money(l.price * l.qty)}</span></div>`; }).join('')}
          <div class="summary-line"><span>${t('packaging')}: ${Object.entries(q.boxes).map(([k, n]) => `${n} × ${UI.boxArt(k, 22)} ${boxName(k)}`).join(' · ') || '—'} <button class="link-btn small" data-act="k1Reusable">${K1.reusable ? '✓' : '✕'} ${t('reusable')}</button></span><span>${money(q.packaging)}</span></div>
          <div class="summary-line total"><span>${t('total')}</span><span>${money(q.total)}</span></div>
        </div>
        ${u ? `<div class="notice ok">${icon.check}<span>${esc(u.name.replace(/\s*\(.*\)$/, ''))} · ${ZAD.loyalty(u.id).stamps}/${ZAD.db.config.rewardAfter} ${ar ? 'أختام' : 'stamps'}${q.free ? ' · 🎁' : ''}</span></div>` : ''}
        <div class="grid g2">
          <button class="btn btn-primary btn-xl" data-act="k1Pay" data-m="card">${icon.nfc} ${t('payCard')}</button>
          <button class="btn btn-dark btn-xl" data-act="k1Pay" data-m="apple_pay"> ${t('applePay')}</button>
        </div>
        <p class="tiny muted center" style="margin:0">${q.containers ? `${t('refundTo')}${u ? ' ' + t('savedAcct') : ''}. ` : ''}${simTag('Simulated payment')}</p>`,
      foot: `<button class="btn btn-ghost" data-act="k1PayStep" data-s="${u ? 'stamps' : 'phone'}">${icon.arrowL} ${t('back')}</button>`
    };
  }

  // booking happens on the phone, in the Zad Business app — the station only shows where to do it
  function adInfoScreen() {
    const ar = lang === 'ar';
    const P = ZAD.AD_PLANS;
    return {
      head: screenHead(ar ? 'أعلن على هذي الشاشة' : 'Advertise on this screen'),
      body: `<div class="stack" style="margin:auto 0;gap:14px">
        <div class="row" style="gap:16px;align-items:center;flex-wrap:nowrap">${UI.qr('https://zad.qa/business', { size: 120 })}
          <div class="stack" style="gap:6px"><h2 style="margin:0">${ar ? 'احجز من تطبيق زاد للأعمال' : 'Book it in the Zad Business app'}</h2>
          <p class="muted" style="margin:0">${ar ? 'امسح الكود بجوالك، اختر المدة، اكتب إعلانك وادفع — ويطلع على الشاشة فورًا.' : 'Scan with your phone, pick a plan, write your ad and pay — it goes live on the screen right away.'}</p></div></div>
        <div class="ad-plans">${Object.values(P).map((p) => `<label><b>${ar ? p.labelAr : p.label}</b><span>${money(p.price)}</span></label>`).join('')}</div>
      </div>`,
      foot: `<button class="btn btn-ghost" data-act="k1Home">${icon.arrowL} ${t('back')}</button>`
    };
  }

  function adBookScreen() {
    const ad = K1.ad || { step: 'form', plan: 'month' };
    const ar = lang === 'ar';
    const P = ZAD.AD_PLANS;
    const slide = `<div class="ad-screen preview"><span class="ad-badge">${ar ? 'إعلان' : 'AD'}</span><div class="ad-slide on" dir="${dir()}" style="background:linear-gradient(120deg,#7A5A12,#C99A2E)"><span class="ad-ic">📣</span><div><b>${esc(ad.business || t('adBiz'))}</b><span>${esc(ad.message || t('adMsg'))}</span></div></div></div>`;
    if (ad.step === 'live') return {
      head: screenHead(t('adLive')),
      body: `<div class="center stack" style="margin:auto 0"><div class="success-burst">${icon.check}</div><h2 style="margin:0">${t('adLive')}</h2><p class="muted" style="margin:0">${t('adLiveSub')}</p>${slide}</div>`,
      foot: `<span class="spacer"></span><button class="btn btn-primary btn-lg" data-act="k1Home">${t('done')}</button>`
    };
    if (ad.step === 'pay' || ad.step === 'paying') return {
      head: screenHead(t('adTitle')),
      body: `<div class="stack"><div class="small muted">${t('adPreview')}</div>${slide}
          <div class="card" style="padding:12px 16px"><div class="summary-line"><span>${ar ? P[ad.plan].labelAr : P[ad.plan].label} · ${ar ? 'كل شاشات المحطة' : 'this station'}</span><span>${money(P[ad.plan].price)}</span></div>
          <div class="summary-line small muted"><span>${t('adPhone')}</span><span class="mono" dir="ltr">+974 ${fmtPhone(ad.phone)}</span></div></div>
          ${ad.step === 'paying' ? `<div class="center"><div class="scanner" style="margin:0 auto;width:80px;height:80px"><i></i></div><b>${t('processing')}</b></div>` : `<button class="btn btn-primary btn-xl" data-act="adPay">${icon.nfc} ${t('pay')} ${money(P[ad.plan].price)}</button>`}
          <p class="tiny muted center" style="margin:0">${simTag('Simulated payment')}</p></div>`,
      foot: `<button class="btn btn-ghost" data-act="adBack" ${ad.step === 'paying' ? 'disabled' : ''}>${icon.arrowL} ${t('back')}</button>`
    };
    return {
      head: screenHead(t('adTitle')),
      body: `<form data-submit="adForm" class="stack" style="gap:10px" id="ad-form">
          <p class="small muted" style="margin:0">${t('adSub')}</p>
          <div class="ad-plans">${Object.entries(P).map(([k, p]) => `<label class="${ad.plan === k ? 'on' : ''}"><input type="radio" name="plan" value="${k}" ${ad.plan === k ? 'checked' : ''}><b>${ar ? p.labelAr : p.label}</b><span>${money(p.price)}</span></label>`).join('')}</div>
          <label class="fld"><span>${t('adBiz')}</span><input name="business" maxlength="28" value="${esc(ad.business)}" placeholder="${ar ? 'مثال: مقهى الدوحة' : 'e.g. Doha Coffee'}"></label>
          <label class="fld"><span>${t('adMsg')}</span><input name="message" maxlength="60" value="${esc(ad.message)}" placeholder="${ar ? 'مثال: خصم ٢٠٪ اليوم فقط' : 'e.g. 20% off today only'}"></label>
          <label class="fld"><span>${t('adPhone')}</span><input name="phone" inputmode="numeric" maxlength="9" value="${esc(fmtPhone(ad.phone))}" placeholder="5XXX XXXX" dir="ltr"></label>
        </form>`,
      foot: `<button class="btn btn-ghost" data-act="k1Home">${t('cancel')}</button><span class="spacer"></span><button class="btn btn-primary btn-lg" type="submit" form="ad-form">${t('next')} ${icon.arrowR}</button>`
    };
  }

  function m1Screen() {
    const m = ZAD.machine(K1.machineId) || ZAD.db.machines.find((x) => x.type === 'dispenser');
    if (m.status !== 'ONLINE') {
      return { head: screenHead(''), body: `<div class="center stack" style="margin:auto"><div class="fail-burst">${icon.settings}</div><h2>Under maintenance</h2><p class="muted">${esc(m.alert || '')}</p><p class="small">An admin can bring this machine back online from the Admin dashboard → Machines.</p></div>` };
    }
    const trucks = ZAD.db.trucks.filter((x) => x.active && x.dispenserId === m.id);
    const clean = ZAD.cleanAt(m.id).length;
    switch (K1.screen) {
      case 'food': return foodScreen();
      case 'boxes': return boxesScreen();
      case 'ad': return adInfoScreen();
      case 'welcome': return {
        head: screenHead(`${t('orderTitle')}<br><span style="font-weight:500;font-size:.85em">${t('orderSub')}</span>`),
        body: `<div class="center stack" style="margin:auto;max-width:440px;width:100%">
          ${UI.leafMark(70, 'var(--sage)')}
          <h1 style="font-size:2.2rem">${t('orderTitle')}</h1><p class="muted" style="margin-top:-8px">${t('orderSub')}</p>
          <div class="big-choice">
            <button class="btn btn-primary btn-xl" data-act="k1Go" data-to="trucks">${icon.cart} ${t('start')}</button>
            <button class="btn btn-sm" data-act="k1Go" data-to="how">${icon.info} ${t('how')}</button>
          </div>
          <div>${langSwitch()}</div>
          <div class="tiny muted">${clean} ${t('cleanInside')}</div>
        </div>`
      };
      case 'how': return {
        head: screenHead(t('how')),
        body: `<div class="stack"><div class="grid g2">
          ${[['cart', 'Order & pay', `Meal + ${money(ZAD.db.config.packagingFee)} reusable packaging.`], ['box', 'We dispense', 'A sanitised container is released to the truck for your meal.'], ['recycle', 'Return anywhere', 'Drop it at any Zad return station.'], ['gift', 'Get rewarded', `${money(ZAD.db.config.deposit)} back + a stamp. Every ${UI.ordinal(ZAD.db.config.rewardAfter + 1)} use is free.`]]
            .map(([ic, h, p]) => `<div class="card"><div class="row" style="gap:10px"><span style="width:30px;color:var(--forest)">${icon[ic]}</span><b>${h}</b></div><p class="small muted" style="margin:6px 0 0">${p}</p></div>`).join('')}
        </div></div>`,
        foot: `<button class="btn btn-ghost" data-act="k1Go" data-to="welcome">${icon.arrowL} ${t('back')}</button>`
      };
      case 'trucks': return {
        head: screenHead(t('chooseTruck')),
        body: `${K1.linkedUserId ? `<div class="notice ok">${icon.check}<span>${t('linked')}: <b>${esc(ZAD.user(K1.linkedUserId).name)}</b></span></div>` : ''}
          <div class="grid g2">${trucks.map((x) => `<button class="kiosk-tile" data-act="k1Truck" data-id="${x.id}" style="background:${esc(x.color)}"><span class="em">${esc(x.emoji)}</span><b>${esc(x.name)}</b><span class="small muted">${esc(x.cuisine)}</span></button>`).join('')}</div>
          ${trucks.length ? '' : '<p class="muted">No trucks are linked to this dispenser.</p>'}`,
        foot: `<button class="btn btn-ghost" data-act="k1Home">${icon.arrowL} ${t('back')}</button>`
      };
      case 'menu': {
        const tr = ZAD.truck(K1.truckId);
        const items = ZAD.db.menu.filter((x) => x.truckId === tr.id && x.available);
        let q = null; try { q = ZAD.quote({ userId: K1.linkedUserId, truckId: tr.id, items: k1Items(), reusable: K1.reusable }); } catch (e) { q = null; }
        const n = k1Items().reduce((s, x) => s + x.qty, 0);
        return {
          head: screenHead(`${esc(tr.emoji)} ${esc(tr.name)}`),
          body: `<div class="grid g3" style="gap:12px">${items.map((x) => { const qn = K1.cart[x.id] || 0; return `<div class="kiosk-tile ${qn ? 'sel' : ''}" data-act="k1Add" data-id="${x.id}" role="button" tabindex="0"><span class="em">${esc(x.emoji)}</span><b>${esc(x.name)}</b><span class="small">${money(x.price)}</span>
              ${qn ? `<span class="qty" style="margin-top:4px"><button class="icon-btn" data-act="k1Dec" data-id="${x.id}" aria-label="Remove one">−</button><b>${qn}</b><span class="icon-btn" aria-hidden="true">+</span></span>` : ''}</div>`; }).join('')}</div>
            <div class="toggle-card ${K1.reusable ? 'on' : ''}" data-act="k1Reusable"><span style="width:34px;color:var(--forest)">${icon.box}</span><div style="flex:1"><b>${t('reusable')}</b><div class="small muted">${money(ZAD.db.config.packagingFee)} · ${money(ZAD.db.config.deposit)} back on return</div></div><input type="checkbox" ${K1.reusable ? 'checked' : ''} tabindex="-1" style="width:22px;height:22px;accent-color:var(--forest)"></div>`,
          foot: `<button class="btn btn-ghost" data-act="k1Go" data-to="trucks">${icon.arrowL} ${t('back')}</button><span class="spacer"></span>
            ${q && n ? `<span class="small"><b>${n}</b> ${t('items')} · <b>${money(q.total)}</b></span>` : ''}
            <button class="btn btn-primary btn-lg" data-act="k1ToPay" ${n ? '' : 'disabled'}>${t('next')} ${icon.arrowR}</button>`
        };
      }
      case 'pay': return payScreen();
      case 'prep': return prepScreen();
      case 'processing': return {
        head: screenHead(t('payment')),
        body: `<div class="center stack" style="margin:auto"><div class="scanner" style="margin:0 auto;width:120px;height:120px"><i></i></div><h2>${t('processing')}</h2><p class="muted">${K1.method === 'apple_pay' ? 'Hold your phone near the reader…' : (lang === 'ar' ? 'قرّب البطاقة من القارئ…' : 'Hold card near the reader…')}</p></div>`
      };
      case 'scan': {
        const waiting = ZAD.db.orders.filter((o) => o.containerCount && !o.dispensedAt && o.status !== 'CANCELLED' && o.dispenserId === m.id).sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);
        return {
          head: screenHead(t('scanOrderTitle')),
          body: `<div class="center"><div class="scanner" style="margin:0 auto 10px;width:120px;height:120px"><i></i></div><p class="muted">Hold the order QR under the scanner, or type the order number.</p></div>
            <form data-submit="k1Scan" class="row" style="flex-wrap:nowrap"><input type="text" name="code" value="${esc(K1.scan)}" placeholder="e.g. ZAD-1042" autocomplete="off" style="font-size:1.2rem" class="mono"><button class="btn btn-primary btn-lg" type="submit">${t('verify')}</button></form>
            <div><div class="small muted" style="margin-bottom:6px">${simTag('Demo')} Orders waiting at this dispenser — tap to simulate a scan:</div>
            <div class="pick-list">${waiting.map((o) => `<button data-act="k1PickOrder" data-payload="ZAD|${o.code}|${o.token}">${icon.qr.replace('<svg', '<svg style="width:22px"')}<span style="flex:1"><b class="mono">${o.code}</b> · ${esc(ZAD.truck(o.truckId).name)}<br><span class="small muted">${o.containerCount} container(s) · ${o.userId ? esc(ZAD.user(o.userId).name) : 'Guest'} · ${ZAD.timeAgo(o.createdAt)}</span></span></button>`).join('') || '<p class="small muted">No web orders waiting. Place one on the customer website first.</p>'}</div></div>`,
          foot: `<button class="btn btn-ghost" data-act="k1Home">${icon.arrowL} ${t('back')}</button>`
        };
      }
      case 'dispense': return {
        head: screenHead(t('dispensing')),
        body: `<div style="margin:auto 0;width:100%" class="stack">
          <h2 class="center">${t('dispensing')}</h2>
          <div class="progress"><i style="width:${(K1.step / 4) * 100}%"></i></div>
          ${checklist(DISPENSE_STEPS(), K1.step)}
          ${K1.orderId && K1.step >= 1 ? `<p class="center small muted">Order <b class="mono">${ZAD.order(K1.orderId).code}</b> → container${ZAD.order(K1.orderId).containerIds.length > 1 ? 's' : ''} <b class="mono">${ZAD.order(K1.orderId).containerIds.join(', ')}</b></p>` : ''}
        </div>`
      };
      case 'done': {
        // the meal waits in the tray; the station takes no new order until it is taken
        const o = ZAD.order(K1.orderId);
        const a = o.userId ? ZAD.loyalty(o.userId) : null;
        const others = (K1.orderIds || []).filter((id) => id !== o.id).map((id) => ZAD.order(id)).filter(Boolean);
        return {
          head: screenHead(t('thanks')),
          body: `<div class="ready-wrap">
            <div class="ready-hero">
              <div class="take-arrow">${icon.arrowD}</div>
              <h2>${t('takeMeal')}</h2>
              <p>${t('takeSub')}</p>
            </div>
            <div class="ready-facts">
              <div><span>${t('orderNo')}</span><b class="mono">${o.code}</b>${others.map((x) => `<b class="mono">${x.code}</b>`).join('')}</div>
              ${o.containerCount ? `<div><span>${lang === 'ar' ? 'لما ترجّع العبوة' : 'When you return the container'}</span><b>${money(o.depositPer * o.containerCount)} ${lang === 'ar' ? 'ترجع لك' : 'back'}</b></div>` : ''}
              <div><span>${lang === 'ar' ? 'معاها في الدرج' : 'Also in the tray'}</span><b>🍴 ${lang === 'ar' ? 'طقم ملاعق ستيل' : 'Steel cutlery set'}</b></div>
            </div>
            ${a ? stampCard(o.userId, true) : ''}
          </div>`,
          foot: `<span class="lock-note"><i class="sensor-dot"></i>${t('sensing')}</span><span class="lock-note lock">🔒 ${t('locked')}</span>`
        };
      }
      case 'bye': return {
        head: screenHead(t('enjoy')),
        body: `<div class="ready-wrap"><div class="ready-hero"><div class="success-burst">${icon.check}</div><h2>${t('enjoy')} 🌿</h2><p>${t('enjoySub')}</p></div></div>`
      };
      case 'error': return {
        head: screenHead(''),
        body: `<div class="center stack" style="margin:auto;max-width:460px"><div class="fail-burst">${icon.x}</div><h2>Can't continue</h2><p>${esc(K1.error)}</p></div>`,
        foot: `<button class="btn btn-ghost" data-act="k1Home">${t('cancel')}</button><span class="spacer"></span><button class="btn btn-primary" data-act="k1Go" data-to="scan">${t('scanExisting')}</button>`
      };
      default: k1Reset(); return m1Screen();
    }
  }

  VIEWS.m1 = {
    iface: 'kiosk', title: 'Machine 1 · Dispenser',
    enter(r) {
      stopTimer();
      if (r.params[0] === 'scan') { k1Reset(); K1.screen = 'scan'; K1.scan = r.params[1] || ''; const o = ZAD.orderByCode(K1.scan); if (o && o.dispenserId) K1.machineId = o.dispenserId; }
    },
    leave: stopTimer,
    render() {
      return `<div class="kiosk-page"><div class="wrap">${machinePicker('dispenser', K1.machineId, 'k1Machine')}${m1Machine()}</div></div>`;
    }
  };

  function m1Machine() {
      const sc = m1Screen();
      const showBoxes = (K1.screen === 'dispense' && K1.step >= 3) || K1.screen === 'done';
      const n = K1.orderId && ZAD.order(K1.orderId) ? ZAD.order(K1.orderId).containerCount : 0;
      return `
        <div class="machine m1">
          <div class="machine-top">${UI.logo({ size: 46 })}<div class="tag">${t('tagline')}</div></div>
          <div class="bezel"><div class="screen" dir="${dir()}">${sc.head}<div class="scr-body">${sc.body}</div>${sc.foot ? `<div class="scr-foot">${sc.foot}</div>` : ''}</div></div>
          <div class="side-panel">
            <div><div style="width:44px;margin:0 auto;color:var(--forest)">${icon.qr}</div><div class="lbl">${t('scanPhone')}</div></div>
            <div class="scanner ${K1.screen === 'scan' ? '' : 'idle'}" data-act="k1LinkPhone" title="Simulate scanning a phone"><i></i></div>
            <div class="lbl">${t('payHere')}</div>
            <div class="tap" data-act="k1Pay" data-m="card" title="Simulate tapping a card" style="cursor:pointer">${icon.nfc.replace('<svg', '<svg style="width:30px;height:30px"')}</div>
            <div class="tiny muted">${ZAD.cleanAt(K1.machineId).length} clean inside</div>
          </div>
          <div class="tray"><div class="tray-inner">${showBoxes ? Array.from({ length: Math.min(n, 3) }, (_, i) => `<div class="box ${K1.screen === 'dispense' ? 'drop' : ''}" style="animation-delay:${i * 0.15}s">زاد | Zad</div>`).join('') : ''}</div><div class="tray-label">${icon.box.replace('<svg', '<svg style="width:20px;height:20px;vertical-align:-4px"')} ${t('tray')}</div></div>
        </div>`;
  }

  /* ================================================================
   * MACHINE 2 — Smart return & sanitisation
   * ================================================================ */
  const K2 = { machineId: 'M2-KAT', screen: 'welcome', cid: '', verify: null, result: null, step: 0, cleanStep: 0, error: null };
  try { const saved = localStorage.getItem('zad_k2_machine'); if (saved) K2.machineId = saved; } catch (e) { /* ignore */ }
  const k2Reset = () => Object.assign(K2, { screen: 'welcome', cid: '', verify: null, result: null, step: 0, cleanStep: 0, error: null });
  const go2 = (screen, patch) => { Object.assign(K2, patch || {}, { screen }); APP.rerender(); };

  // the red laser reads the barcode engraved on the bottom of the container, then the return is checked
  function k2Laser(input) {
    stopTimer();
    const id = ZAD.normaliseContainerId(input);
    go2('laser', { cid: id, verify: null });
    later(1700, () => k2Verify(id));
  }
  function k2Verify(input) {
    const v = ZAD.verifyContainer(input);
    go2('verify', { verify: v, cid: v.container ? v.container.id : ZAD.normaliseContainerId(input) });
  }

  function k2Sense() {
    go2('sensing', { step: 0 });
    later(800, () => {
      go2('sensing', { step: 1 });
      later(800, () => {
        go2('sensing', { step: 2 });
        later(900, () => {
          let res;
          try { res = ZAD.returnContainer(K2.cid, K2.machineId); }
          catch (e) { return go2('fail', { error: e.message }); }
          go2('refund', { result: res, step: 3 });
        });
      });
    });
  }

  function k2Clean() {
    const steps = ZAD.CLEANING_STEPS;
    if (K2.cleanStep >= steps.length) { later(700, () => go2('complete')); return; }
    later(1050, () => {
      try { ZAD.cleaningStep(K2.cid, steps[K2.cleanStep].key); }
      catch (e) { UI.toast(e.message, 'error'); return go2('complete'); }
      K2.cleanStep += 1;
      APP.rerender();
      k2Clean();
    });
  }

  UI.act({
    k2Machine(el) { K2.machineId = el.value; try { localStorage.setItem('zad_k2_machine', el.value); } catch (e) { /* ignore */ } k2Reset(); stopTimer(); APP.rerender(); },
    k2Go(el) { stopTimer(); go2(el.dataset.to); },
    k2Home() { stopTimer(); k2Reset(); APP.rerender(); },
    k2Scan(data) { const v = String(data.cid || '').trim(); if (!v) throw new Error('Scan the barcode or type the serial number'); k2Laser(v); },
    k2Pick(el) { k2Laser(el.dataset.id); },
    k2Insert() { if (K2.screen === 'verify' && K2.verify && K2.verify.ok) go2('insert'); },
    k2Placed() { if (K2.screen === 'insert') k2Sense(); },
    k2StartClean() { go2('cleaning', { cleanStep: 0 }); k2Clean(); },
    k2SkipClean() {
      stopTimer();
      const steps = ZAD.CLEANING_STEPS;
      try { for (let i = K2.cleanStep; i < steps.length; i++) { ZAD.cleaningStep(K2.cid, steps[i].key); K2.cleanStep = i + 1; } }
      catch (e) { UI.toast(e.message, 'error'); }
      go2('complete');
    }
  });

  function m2Screen() {
    const m = ZAD.machine(K2.machineId) || ZAD.db.machines.find((x) => x.type === 'return');
    const cfg = ZAD.db.config;
    if (m.status !== 'ONLINE') {
      return { head: screenHead(''), body: `<div class="center stack" style="margin:auto"><div class="fail-burst">${icon.settings}</div><h2>Temporarily unavailable</h2><p class="muted">${esc(m.alert || 'Maintenance')}</p><p class="small">Please use another Zad return station. An admin can bring this machine back online from Admin → Machines.</p></div>` };
    }
    switch (K2.screen) {
      case 'welcome': return {
        head: screenHead(t('returnTitle')),
        body: `<div class="center stack" style="margin:auto;max-width:440px;width:100%">
          <div class="success-burst" style="background:var(--mint);color:var(--forest)">${icon.recycle}</div>
          <h1 style="font-size:2.2rem">${t('returnTitle')}</h1><p class="muted" style="margin-top:-8px">${t('returnSub')} · ${money(cfg.deposit)}</p>
          <div class="big-choice">
            <button class="btn btn-primary btn-xl" data-act="k2Go" data-to="scan">${icon.qr} ${t('scanContainer')}</button>
            <button class="btn btn-ghost btn-lg" data-act="k2Go" data-to="instructions">${icon.info} ${t('instructions')}</button>
          </div>
          <div>${langSwitch()}</div>
        </div>`
      };
      case 'instructions': return {
        head: screenHead(t('instructions')),
        body: `<ol class="checklist">${[['No need to wash it', 'Leftover food is fine — we remove residue.'], ['Scan the barcode', 'Turn the container over and hold the engraved barcode under the red scanner.'], ['Drop it in', 'When the slot opens, place the container inside.'], ['Get your refund', `${money(cfg.deposit)} back instantly to your original payment method. Accounts also get a stamp.`]].map(([h, p], i) => `<li class="done"><span class="st">${i + 1}</span><span><b>${h}</b><br><span class="small muted" style="font-weight:500">${p}</span></span></li>`).join('')}</ol>`,
        foot: `<button class="btn btn-ghost" data-act="k2Home">${icon.arrowL} ${t('back')}</button><span class="spacer"></span><button class="btn btn-primary" data-act="k2Go" data-to="scan">${t('scanContainer')}</button>`
      };
      case 'scan': {
        const out = ZAD.db.containers.filter((c) => ['IN_USE', 'DISPENSED'].includes(c.status)).map((c) => ({ c, o: ZAD.order(c.orderId) })).filter((x) => x.o).sort((a, b) => b.o.createdAt - a.o.createdAt).slice(0, 4);
        const ar = lang === 'ar';
        return {
          head: screenHead(ar ? 'امسح الباركود' : 'Scan the barcode'),
          body: `<div class="center stack" style="gap:8px">
              <div>${UI.barcode(out[0] ? out[0].c.id : 'ZC-1001', { cls: 'scanning' }).replace('<svg', '<div class="laser"></div><svg')}</div>
              <p class="muted" style="margin:0">${ar ? 'اقلب العبوة وقرّب الباركود المحفور تحتها من الماسح الأحمر.' : 'Turn the container over and hold the engraved barcode under the red scanner.'}</p>
            </div>
            <form data-submit="k2Scan" class="row" style="flex-wrap:nowrap"><input type="text" name="cid" value="${esc(K2.cid)}" placeholder="${ar ? 'أو اكتب الرقم التسلسلي' : 'or type the serial number'} · ZC-1012" autocomplete="off" class="mono" style="font-size:1.05rem"><button class="btn btn-primary" type="submit">${t('verify')}</button></form>
            <div><div class="small muted" style="margin-bottom:6px">${simTag('Demo')} ${ar ? 'عبوات مع الزبائن — اضغط لمحاكاة المسح:' : 'Containers out with customers — tap to simulate the laser scan:'}</div>
            <div class="pick-list">${out.map(({ c, o }) => `<button data-act="k2Pick" data-id="${c.id}">${UI.barcode(c.id, { cls: 'sm' })}<span style="flex:1"><b>${o.userId ? esc(ZAD.user(o.userId).name) : (ar ? 'زائر' : 'Guest')}</b><br><span class="small muted">${esc(ZAD.truck(o.truckId).name)} · ${ZAD.timeAgo(o.createdAt)}</span></span></button>`).join('') || `<p class="small muted">${ar ? 'ما في عبوات مع الزبائن الحين.' : 'No containers are out right now.'}</p>`}</div></div>`,
          foot: `<button class="btn btn-ghost" data-act="k2Home">${icon.arrowL} ${t('back')}</button>`
        };
      }
      case 'laser': return {
        head: screenHead(lang === 'ar' ? 'جارٍ قراءة الباركود…' : 'Reading barcode…'),
        body: `<div class="center stack" style="margin:auto 0;gap:14px">
            <div>${UI.barcode(K2.cid).replace('<svg', '<div class="laser"></div><svg')}</div>
            <h2 style="margin:0">${lang === 'ar' ? 'الليزر يقرأ الباركود المحفور…' : 'Laser reading the engraved barcode…'}</h2>
            <p class="muted mono" style="margin:0">${esc(K2.cid)}</p>
          </div>`
      };
      case 'verify': {
        const v = K2.verify;
        if (!v.ok) return {
          head: screenHead(t('scanContainer')),
          body: `<div class="center stack" style="margin:auto;max-width:480px"><div class="fail-burst">${icon.x}</div><h2>${v.duplicate ? 'Already returned' : 'Not eligible'}</h2><p>${esc(v.reason)}</p>${v.duplicate ? `<p class="small muted">Duplicate-refund protection: each container can be refunded once per order.</p>` : ''}</div>`,
          foot: `<button class="btn btn-ghost" data-act="k2Home">${t('cancel')}</button><span class="spacer"></span><button class="btn btn-primary" data-act="k2Go" data-to="scan">${t('scanContainer')}</button>`
        };
        const o = v.order;
        return {
          head: screenHead(lang === 'ar' ? 'تم التحقق من العبوة' : 'Container verified'),
          body: `<div class="stack">
            <div class="ok-banner" dir="${dir()}"><span class="tick">${icon.check}</span><span><b>${lang === 'ar' ? `تقدر ترجعها الحين${v.user ? ' يا ' + esc(v.user.name.replace(/\s*\(.*\)$/, '')) : ''} ✓` : `You can return it now${v.user ? ', ' + esc(v.user.name.replace(/\s*\(.*\)$/, '')) : ''} ✓`}</b><span class="small">${lang === 'ar' ? 'تمت قراءة الباركود' : 'Barcode read'} · ${boxName(ZAD.boxKind(v.container))} <span class="mono">${v.container.id}</span> · ${lang === 'ar' ? 'طلب' : 'order'} <span class="mono">${o.code}</span> (${esc(ZAD.truck(o.truckId).name)})</span></span></div>
            <div class="grid g2">
              <div class="card"><div class="small muted">Customer</div><b>${v.user ? esc(v.user.name) : 'Guest'}</b>${v.user ? `<div class="small muted">${v.stamps}/${cfg.rewardAfter} stamps</div>` : '<div class="small muted">No stamps for guests</div>'}</div>
              <div class="card ${v.isReward ? 'hl' : ''}" style="${v.isReward ? 'background:var(--lime)' : ''}"><div class="small muted">Refund on return</div><div class="big-number" style="font-size:2.2rem">${money(v.refund)}</div>${v.isReward ? '<b>🎁 Free 6th use</b>' : `<div class="small muted">Deposit · ${money(o.feePer - o.depositPer)} service fee kept</div>`}</div>
            </div>
            <div class="small muted">Checks passed: registered container ✓ · active transaction ✓ · not yet returned ✓ · payment confirmed ✓</div>
          </div>`,
          foot: `<button class="btn btn-ghost" data-act="k2Home">${t('cancel')}</button><span class="spacer"></span><button class="btn btn-primary btn-lg" data-act="k2Insert">${icon.arrowD} ${t('insert')}</button>`
        };
      }
      case 'insert': return {
        head: screenHead(t('insert')),
        body: `<div class="center stack" style="margin:auto;max-width:460px">
          <div style="width:80px;margin:0 auto;color:var(--forest);animation:pulse 1.6s infinite;border-radius:50%">${icon.arrowD}</div>
          <h2>The slot is open</h2><p class="muted">Place container <b class="mono">${esc(K2.cid)}</b> in the slot ${lang === 'ar' ? '' : 'on the left'}. The door closes automatically.</p>
          <button class="btn btn-primary btn-xl" data-act="k2Placed">${simTag('Simulate')} Container placed in slot</button>
        </div>`,
        foot: `<button class="btn btn-ghost" data-act="k2Home">${t('cancel')}</button>`
      };
      case 'sensing': return {
        head: screenHead('Checking container'),
        body: `<div class="stack" style="margin:auto 0">
          <h2 class="center">Confirming physical return…</h2>
          ${checklist([{ label: 'Container detected in slot', reading: 'Weight sensor · 214 g' }, { label: `Barcode matches ${K2.cid}`, reading: 'Laser barcode read' }, { label: 'Accepted into dirty compartment', reading: 'Door locked' }], K2.step)}
          <p class="tiny muted center">Refund is only issued after the machine confirms the container is physically inside.</p>
        </div>`
      };
      case 'refund': {
        const r = K2.result;
        return {
          head: screenHead(r.isReward ? t('congrats') : t('returnOk')),
          body: `<div class="center stack" style="margin:auto;max-width:480px">
            <div class="success-burst ${r.isReward ? 'gold' : ''}">${r.isReward ? icon.gift : icon.check}</div>
            ${r.isReward ? `<h2>Congratulations! ${money(r.refund.amount)} refunded.</h2><p>${t('freeNext')}</p>` : `<h2>Return successful! ${money(r.refund.amount)} refunded.</h2>`}
            <p class="small muted">Sent to the original payment method (${UI.methodLabel(r.refund.method)}) ${simTag('Simulated refund')}</p>
            ${r.account ? `<div style="display:flex;justify-content:center">${stamps(r.account.stamps, { labels: false })}</div><div class="small">${r.isReward ? 'Your card has reset — start collecting again!' : `${r.account.stamps}/${cfg.rewardAfter} stamps`}</div>` : ''}
          </div>`,
          foot: `<button class="btn btn-ghost" data-act="k2SkipClean">${t('done')}</button><span class="spacer"></span><button class="btn btn-primary btn-lg" data-act="k2StartClean">${icon.drop} ${t('cleaning')}</button>`
        };
      }
      case 'cleaning': return {
        head: screenHead(`${t('cleaning')} · <span class="mono">${esc(K2.cid)}</span>`),
        body: `<div class="stack">
          <div class="progress"><i style="width:${(K2.cleanStep / ZAD.CLEANING_STEPS.length) * 100}%"></i></div>
          ${checklist(ZAD.CLEANING_STEPS.map((s) => ({ label: lang === 'ar' ? s.ar : s.label, reading: s.reading })), K2.cleanStep)}
          <p class="tiny muted center">${simTag('Simulated cleaning')} Each stage is logged; the container only becomes available after inspection passes.</p>
        </div>`,
        foot: `<span class="small muted">Status: ${UI.pill((ZAD.container(K2.cid) || {}).status || '')}</span><span class="spacer"></span><button class="btn btn-ghost" data-act="k2SkipClean">Skip ahead ⏭</button>`
      };
      case 'complete': {
        const r = K2.result;
        const c = ZAD.container(K2.cid);
        return {
          head: screenHead(t('thanks')),
          body: `<div class="center stack" style="margin:auto;max-width:520px;width:100%">
            <h2>${t('thanks')} 🌿</h2>
            <div class="grid g2">
              <div class="kpi"><div class="lbl">Refunded</div><div class="val">${money(r.refund.amount)}</div><div class="sub">${r.isReward ? 'free 6th use' : 'deposit'}</div></div>
              <div class="kpi hl"><div class="lbl">${t('wasteAvoided')}</div><div class="val">≈ ${cfg.gramsPerSingleUse} g</div><div class="sub">1 single-use container (estimate)</div></div>
            </div>
            ${r.account ? `<div class="card"><div class="small muted" style="margin-bottom:8px">Loyalty progress</div><div style="display:flex;justify-content:center">${stamps(ZAD.loyalty(r.account.userId).stamps, { labels: false })}</div><div class="small" style="margin-top:6px">${esc(UI.rewardMessage(ZAD.loyalty(r.account.userId).stamps).title)}</div></div>` : '<p class="small muted">Create a Zad account to earn stamps — your 6th use is free.</p>'}
            ${c ? `<div class="small muted">Container <b class="mono">${c.id}</b> · ${UI.pill(c.status)} · ${esc(c.location)} · ${c.cycles} uses</div>` : ''}
          </div>`,
          foot: `<button class="btn btn-ghost" data-act="k2Go" data-to="scan">${t('returnAnother')}</button><span class="spacer"></span><button class="btn btn-primary btn-lg" data-act="k2Home">${t('finish')}</button>`
        };
      }
      case 'fail': return {
        head: screenHead(''),
        body: `<div class="center stack" style="margin:auto;max-width:460px"><div class="fail-burst">${icon.x}</div><h2>Return not accepted</h2><p>${esc(K2.error)}</p><p class="small muted">The slot has released the container. No refund was issued.</p></div>`,
        foot: `<button class="btn btn-ghost" data-act="k2Home">${t('cancel')}</button>`
      };
      default: k2Reset(); return m2Screen();
    }
  }

  VIEWS.m2 = {
    iface: 'kiosk', title: 'Machine 2 · Return station',
    enter(r) {
      stopTimer();
      if (r.params[0] === 'scan') { k2Reset(); K2.screen = 'scan'; K2.cid = r.params[1] || ''; }
    },
    leave: stopTimer,
    render() {
      return `<div class="kiosk-page"><div class="wrap">${machinePicker('return', K2.machineId, 'k2Machine')}${m2Machine()}</div></div>`;
    }
  };

  function m2Machine() {
      const sc = m2Screen();
      const slotOpen = K2.screen === 'insert';
      const inserting = K2.screen === 'sensing';
      const m = ZAD.machine(K2.machineId);
      const dirty = m ? ZAD.db.containers.filter((c) => c.machineId === m.id && c.status === 'RETURNED_DIRTY').length : 0;
      return `
        <div class="machine m2">
          <div class="machine-top">${UI.logo({ size: 46 })}<div class="tag">${t('tagline')}</div></div>
          <div class="slot-panel">
            <h3 dir="${dir()}">${t('returnHere')}</h3>
            <div class="center" style="color:var(--forest);width:34px;margin:-6px auto">${icon.arrowD}</div>
            <div class="slot ${slotOpen ? 'open' : ''}" ${slotOpen ? 'data-act="k2Placed" title="Simulate placing the container" style="cursor:pointer"' : ''}>${inserting ? '<div class="box in">زاد | Zad</div>' : ''}</div>
            <div class="mini-steps" dir="${dir()}">
              <div>${icon.recycle}<span><b>1</b> ${t('step1')}</span></div>
              <div>${icon.drop}<span><b>2</b> ${t('step2')}</span></div>
              <div>${icon.leaf}<span><b>3</b> ${t('step3')}</span></div>
            </div>
            <div class="tiny muted center">Dirty compartment: ${dirty}/${m ? m.capacity : 0}</div>
          </div>
          <div class="bezel"><div class="screen" dir="${dir()}">${sc.head}<div class="scr-body">${sc.body}</div>${sc.foot ? `<div class="scr-foot">${sc.foot}</div>` : ''}</div></div>
        </div>`;
  }

  /* ================================================================
   * ZAD STATION — one physical unit like the product render:
   * return wing (Machine 2) on the left, ordering screen + scanner + payment (Machine 1), collect tray below.
   * ================================================================ */
  const ST = { mode: 'order' };
  const STATION_M1 = 'M1-KAT';
  const STATION_M2 = 'M2-KAT';

  UI.act({
    stOrder() { stopTimer(); ST.mode = 'order'; const keep = K1.linkedUserId; k1Reset(); K1.linkedUserId = keep; K1.machineId = STATION_M1; go1('food'); },
    stScanOrder() { stopTimer(); ST.mode = 'order'; k1Reset(); K1.machineId = STATION_M1; go1('scan'); },
    stReturn() { if (K1.screen === 'done' && ST.mode === 'order') throw new Error(t('collectFirst')); stopTimer(); ST.mode = 'return'; k2Reset(); K2.machineId = STATION_M2; go2('scan'); }
  });

  function stationWelcome() {
    return {
      head: screenHead(`${t('orderTitle')}<br><span style="font-weight:500;font-size:.85em">${t('orderSub')}</span>`),
      body: `<div class="center stack" style="margin:auto;max-width:420px;width:100%">
        ${UI.leafMark(58, 'var(--sage)')}
        <h1 style="font-size:2rem;margin:0">${t('orderTitle')}</h1><p class="muted" style="margin:-4px 0 4px">${t('orderSub')}</p>
        <div class="big-choice">
          <button class="btn btn-primary btn-xl" data-act="stOrder">${icon.cart} ${t('start')}</button>
          <button class="btn btn-ghost btn-lg" data-act="stReturn">${icon.recycle} ${t('returnTitle')}</button>
          <button class="btn btn-sm" data-act="k1Go" data-to="boxes">${UI.boxArt('rect', 28)} ${lang === 'ar' ? 'شوف صحوننا' : 'See our containers'}</button>
        </div>
        <div>${langSwitch()}</div>
        <div class="tiny muted">☎ ${t('help')} · <b dir="ltr">${HOTLINE}</b></div>
      </div>`
    };
  }

  function stationScreen() {
    K1.machineId = STATION_M1;
    K2.machineId = STATION_M2;
    if (ST.mode === 'return' && K2.screen === 'welcome') ST.mode = 'order';
    if (ST.mode === 'return') return m2Screen();
    if (K1.screen === 'welcome') return stationWelcome();
    return m1Screen();
  }

  /* Paid advertising screen on the front of the station: ads come from the shared database (anyone can book one
     on the station itself), plus a house slide inviting businesses to advertise. */
  const AD_SECS = 4;
  const SLOGANS = [
    ['Make a difference, one meal at a time.', 'اصنع الفرق… وجبة بوجبة'],
    ['Small return. Big impact.', 'رجعة صغيرة… أثر كبير'],
    ['Your meal, our planet, one choice.', 'وجبتك، عالمنا، قرار واحد'],
    ['Be the change you can taste.', 'كن التغيير اللي تتذوقه'],
    ['Every return is a step toward a greener Qatar.', 'كل عبوة ترجعها خطوة لقطر أخضر'],
    ['Eat well. Return it. Repeat.', 'كُل، رجّع، وكرّر']
  ];
  const rotIndex = (n, secs) => Math.floor(Date.now() / (secs * 1000)) % n;
  function adSlides() {
    const ar = lang === 'ar';
    const ads = ZAD.activeAds().map((a) => ({ h: ar && a.businessAr ? a.businessAr : a.business, p: ar && a.messageAr ? a.messageAr : a.message, ic: a.icon || '📣', bg: a.bg, act: '' }));
    ads.push({ h: t('advertise'), p: `${t('adTap')} · ${ar ? 'من' : 'from'} ${money(ZAD.AD_PLANS.day.price)}`, ic: '📣', bg: '#2E4A2A,#5E8C4A', act: 'adStart' });
    return ads;
  }
  function adScreen() {
    const ads = adSlides();
    const on = rotIndex(ads.length, AD_SECS);
    return `<div class="bezel st-ad" data-act="adStart" title="${t('adTap')}"><div class="ad-screen" data-rot="${AD_SECS}">
      <span class="ad-badge">${lang === 'ar' ? 'إعلان' : 'AD'}</span>
      ${ads.map((a, i) => `<div class="ad-slide ${i === on ? 'on' : ''}" dir="${dir()}" style="background:linear-gradient(120deg,${a.bg})"><span class="ad-ic">${a.ic}</span><div><b>${esc(a.h)}</b><span>${esc(a.p)}</span></div></div>`).join('')}
    </div></div>`;
  }
  function sloganStrip() {
    const on = rotIndex(SLOGANS.length, 5);
    return `<div class="st-slogan" data-rot="5">${SLOGANS.map((s, i) => `<span class="${i === on ? 'on' : ''}" dir="${dir()}">🌿 ${lang === 'ar' ? s[1] : s[0]}</span>`).join('')}</div>`;
  }
  // keep every rotating strip moving without redrawing the machine
  setInterval(() => {
    document.querySelectorAll('[data-rot]').forEach((box) => {
      const kids = box.querySelectorAll(':scope > .ad-slide, :scope > span:not(.ad-badge)');
      if (!kids.length) return;
      const on = rotIndex(kids.length, Number(box.dataset.rot));
      kids.forEach((k, i) => k.classList.toggle('on', i === on));
    });
  }, 500);

  function stockWindow() {
    const clean = ZAD.cleanAt(STATION_M1);
    const by = { rect: 0, bowl: 0, mini: 0 };
    clean.forEach((c) => { by[ZAD.boxKind(c)] = (by[ZAD.boxKind(c)] || 0) + 1; });
    const col = (k) => `<div class="col ${k}">${Array.from({ length: Math.min(by[k], 6) }, () => '<i></i>').join('')}</div>`;
    return `<div class="st-stock module" title="${clean.length} ${t('cleanInside')}"><div class="glass">${col('rect')}${col('bowl')}${col('mini')}</div>
      <div class="stock-counts">${['rect', 'bowl', 'mini'].map((k) => `<span title="${boxName(k)}"><b>${by[k]}</b>${k === 'rect' ? '▭' : k === 'bowl' ? '◡' : '▫'}</span>`).join('')}</div>
      <span class="mod-lbl">${lang === 'ar' ? 'المخزون' : 'In stock'}</span></div>`;
  }

  const trayBoxes = () => (K1.orderIds && K1.orderIds.length ? K1.orderIds : [K1.orderId]).flatMap((id) => { const o = id && ZAD.order(id); return o ? o.containerIds.map((cid) => ZAD.boxKind(ZAD.container(cid) || {})) : []; });

  function stationMachine() {
    const ar = lang === 'ar';
    const sc = stationScreen();
    const showBoxes = ST.mode === 'order' && ((K1.screen === 'dispense' && K1.step >= 3) || (K1.screen === 'prep' && K1.step >= 3) || K1.screen === 'done');
    const waitingPickup = ST.mode === 'order' && K1.screen === 'done';
    const slotOpen = ST.mode === 'return' && K2.screen === 'insert';
    const inserting = ST.mode === 'return' && K2.screen === 'sensing';
    const scanning = ST.mode === 'order' && (K1.screen === 'scan' || (K1.screen === 'pay' && K1.payStep === 'phone'));
    const paying = ST.mode === 'order' && K1.screen === 'pay' && K1.payStep === 'card';
    const laser = ST.mode === 'return' && ['scan', 'laser'].includes(K2.screen);
    return `<div class="station pro">
      <div class="st-wing">
        <div class="w-head" dir="${dir()}"><span class="w-ic">${icon.recycle}</span><div><b>${ar ? 'إرجاع' : 'Return'}</b><small>${ar ? 'العبوات المستعملة' : 'used containers'}</small></div></div>
        <div class="w-scanner ${laser ? 'on' : ''}"><div class="glass"></div><span>${ar ? 'امسح الباركود' : 'Scan barcode'}</span></div>
        <div class="slot ${slotOpen ? 'open' : ''}" ${slotOpen ? 'data-act="k2Placed" title="Place the container" style="cursor:pointer"' : ''}><div class="slot-door"></div>${inserting ? `<div class="slot-box in">${UI.boxArt('rect', 110)}</div>` : ''}</div>
        <div class="w-steps" dir="${dir()}">
          <span><i>1</i>${ar ? 'امسح' : 'Scan'}</span><span><i>2</i>${ar ? 'أدخل' : 'Insert'}</span><span><i>3</i>${ar ? '٤ ريال' : 'QAR 4 back'}</span>
        </div>
        <div class="wing-sticker" dir="${dir()}">${ar ? 'كل عبوة ترجعها خطوة لقطر أخضر' : 'Every return is a step toward a greener Qatar.'}</div>
        <div class="w-kick"></div>
      </div>
      <div class="st-main">
        <div class="st-head">
          <div class="st-brand">${UI.logo({ size: 40 })}${sloganStrip()}</div>
          <div class="st-headr"><span class="st-status"><span class="led"></span>${ar ? 'متصل · مركز زاد' : 'Online · Zad HQ'}</span><span class="st-help">☎ ${ar ? 'مساعدة ٢٤/٧' : '24/7 help'} <b dir="ltr">${HOTLINE}</b></span></div>
        </div>
        ${adScreen()}
        <div class="st-mid">
          <div class="bezel st-screen"><div class="screen" dir="${dir()}">${sc.head}<div class="scr-body">${sc.body}</div>${sc.foot ? `<div class="scr-foot">${sc.foot}</div>` : ''}</div></div>
          <div class="st-side">
            <div class="st-scan module"><div class="scanner ${scanning ? '' : 'idle'}" data-act="k1LinkPhone" title="Scan your phone"><i></i></div><span class="mod-lbl">${ar ? 'امسح QR' : 'Scan QR'}</span></div>
            <div class="st-pay module ${paying ? 'live' : ''}"><div class="tap" data-act="k1Pay" data-m="card" title="Tap card">${icon.nfc}</div><span class="mod-lbl">${ar ? 'بطاقة · Apple Pay' : 'Card · Apple Pay'}</span></div>
            ${stockWindow()}
          </div>
        </div>
        <div class="st-tray ${waitingPickup ? 'waiting' : ''}" ${waitingPickup ? 'data-act="k1Collect" role="button" title="Take your meal"' : ''}>
          <div class="tray-inner">${showBoxes ? trayBoxes().slice(0, 4).map((k, i) => `<div class="tray-box ${K1.screen === 'dispense' || K1.screen === 'prep' ? 'drop' : ''}" style="animation-delay:${i * 0.15}s">${UI.boxArt(k, 96)}</div>`).join('') + `<div class="tray-box cutlery ${K1.screen === 'prep' ? 'drop' : ''}" style="animation-delay:.3s" title="${ar ? 'طقم ملاعق وشوك ستيل' : 'Steel cutlery set'}">${UI.cutleryArt(44)}</div>` : ''}${waitingPickup ? `<span class="tray-take">${ar ? '👆 اضغط لأخذ طلبك' : '👆 Tap to take your meal'}</span>` : ''}</div>
          <div class="tray-label">${waitingPickup ? (ar ? '● طلبك هنا' : '● Your meal is here') : (ar ? 'استلم طلبك' : 'Pick up')}</div>
        </div>
        <div class="st-lower"><div class="st-vent"></div><span class="engr">زاد · Zad</span><div class="st-kick"></div></div>
      </div>
      <div class="st-base"></div>
    </div>`;
  }

  /* Hooks used by the Machine + Phone screen (the phone sends scans to these machines) */
  window.KIOSK = {
    AR_NAMES, gameTap: gAutoTap,
    showcase: false,
    m1Machine, m2Machine, machinePicker, stationMachine,
    K1, K2, ST, go1, go2, k1Reset, k2Reset, k2Sense, k2Clean, pay: k1DoPay,
    setMode(m) { ST.mode = m === 'return' ? 'return' : 'order'; },
    collect() { k1Collect(); },
    resetStation() { stopTimer(); k1Reset(); k2Reset(); ST.mode = 'order'; K1.machineId = STATION_M1; K2.machineId = STATION_M2; },
    startOrder() { stopTimer(); if (ST.mode === 'return') k2Reset(); ST.mode = 'order'; const keep = K1.linkedUserId; k1Reset(); K1.linkedUserId = keep; K1.machineId = STATION_M1; go1('food'); },
    shiftCat, setCat(name) { const i = groupsHere().findIndex((g) => g[0] === name); if (i >= 0) { K1.slide = 'from-prev'; K1.cat = i; APP.rerender(); } },
    typeDigit(d) { if (K1.phoneInput.length < 8) K1.phoneInput += d; APP.rerender(); },
    phoneGo() { UI.safely(() => { const d = digits(K1.phoneInput); if (d.length !== 8) return; let u = ZAD.findUserByPhone(d); let created = false; if (!u) { u = ZAD.createUser({ name: `Zad customer ••${d.slice(-2)}`, phone: d }); created = true; } Object.assign(K1, { linkedUserId: u.id, newAcct: created, payStep: 'stamps' }); APP.rerender(); }); },
    adStart() { stopTimer(); if (ST.mode === 'return') k2Reset(); ST.mode = 'order'; Object.assign(K1, { screen: 'ad', ad: { step: 'form', plan: 'month', business: '', message: '', phone: '' } }); APP.rerender(); },
    get m1Id() { return K1.machineId; },
    get m2Id() { return K2.machineId; },
    stop: stopTimer,
    scanOrder(payload) {
      stopTimer();
      k1Reset();
      ST.mode = 'order';
      const o = ZAD.orderByCode(ZAD.parseOrderInput(payload).code);
      if (o && o.dispenserId && !window.KIOSK.showcase) K1.machineId = o.dispenserId;
      if (window.KIOSK.showcase) K1.machineId = STATION_M1;
      k1RunDispense(payload);
    },
    linkUser(userId) {
      if (ST.mode === 'return') { stopTimer(); k2Reset(); ST.mode = 'order'; }
      if (!['welcome', 'trucks', 'menu', 'pay', 'food'].includes(K1.screen)) { stopTimer(); k1Reset(); }
      K1.linkedUserId = userId || null;
      if (K1.screen === 'welcome') K1.screen = 'food';
      if (K1.screen === 'pay') K1.payStep = K1.linkedUserId ? 'stamps' : 'card';
      APP.rerender();
    },
    returnContainer(id) {
      stopTimer();
      k2Reset();
      ST.mode = 'return';
      if (window.KIOSK.showcase) K2.machineId = STATION_M2;
      k2Laser(id);
    }
  };
})();
