/* Machine + Phone: the Zad station standing at a food-truck market, with the customer's phone next to it.
 * - Machine and phone share the same live data: every order, dispense, refund and stamp shows on both at once.
 * - Buttons on the phone ("Scan at Machine 1", "Return", "Your Zad pass") act on the machine next to it.
 * - Presentation mode walks an audience through ordering → collecting → returning → stamps 1…5 → QAR 5 off the 6th meal. */
(function () {
  'use strict';
  const { esc, icon } = UI;
  const VIEWS = (window.VIEWS = window.VIEWS || {});
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let lastLink = null;

  const isAr = () => { try { return localStorage.getItem('zad_kiosk_lang') === 'ar'; } catch (e) { return false; } };

  function flash(text) {
    lastLink = { text, at: Date.now() };
    setTimeout(() => { if (lastLink && Date.now() - lastLink.at >= 2400) { lastLink = null; APP.rerender(); } }, 2500);
  }

  const TARGET = () => (location.origin === 'null' ? '*' : location.origin);
  // messages go to the customer phone (and to its enlarged copy, if open)
  function phone(msg) {
    ['phone-frame', 'big-cust'].forEach((id) => { const f = document.getElementById(id); if (f && f.contentWindow) f.contentWindow.postMessage(msg, TARGET()); });
  }
  function bizPhone(msg) {
    ['biz-frame', 'big-biz'].forEach((id) => { const f = document.getElementById(id); if (f && f.contentWindow) f.contentWindow.postMessage(msg, TARGET()); });
  }

  /* ---------- messages from the phone ---------- */
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin) return;
    const d = e.data;
    if (!d || typeof d !== 'object' || !d.zad) return;
    if (!/^#\/showcase/.test(location.hash)) return;
    UI.safely(() => {
      if (d.zad === 'scanOrder' && typeof d.payload === 'string') {
        flash('Phone → Zad station · order QR scanned'); window.KIOSK.scanOrder(d.payload);
      } else if (d.zad === 'returnContainer' && typeof d.id === 'string') {
        flash(`Phone → return side · ${d.id} scanned`); window.KIOSK.returnContainer(d.id);
      } else if (d.zad === 'scanPhone') {
        const u = ZAD.currentUser();
        flash('Phone → Zad station · rewards linked'); window.KIOSK.linkUser(u ? u.id : null);
      }
    });
  });

  /* ================================================================
   * PRESENTATION MODE
   * ================================================================ */
  const P = { on: false, i: -1, busy: false, auto: false, uid: null, orderId: null, cid: null, run: 0, phoneNo: '' };
  const burger = () => ZAD.db.menu.find((m) => m.truckId === 'T-DUNE' && m.name === 'Classic Smash Burger') || ZAD.db.menu.find((m) => m.truckId === 'T-DUNE');

  async function waitFor(cond, ms) {
    const end = Date.now() + (ms || 15000);
    while (Date.now() < end) { if (cond()) return true; await sleep(150); }
    return false;
  }

  // one complete purchase → dispense → collect → return → clean, straight through the shared business rules
  function quickOrder(uid) {
    const st = ZAD.stockOf('M1-KAT', burger().id); if (st && st.qty < 2) ZAD.restock('M1-KAT', burger().id);
    const o = ZAD.placeOrder({ userId: uid, truckId: 'T-DUNE', items: [{ menuItemId: burger().id, qty: 1 }], channel: 'kiosk', method: 'card' });
    ZAD.dispense(`ZAD|${o.code}|${o.token}`, o.dispenserId);
    ['ACCEPTED', 'PREPARING', 'READY', 'COMPLETED'].forEach((s) => ZAD.setOrderStatus(o.id, s));
    return o;
  }
  function quickCycle(uid) {
    const o = quickOrder(uid);
    const cid = o.containerIds[0];
    ZAD.returnContainer(cid, 'M2-KAT');
    ZAD.CLEANING_STEPS.forEach((s) => ZAD.cleaningStep(cid, s.key));
  }

  const typeNumber = async (num) => { for (const d of num) { await sleep(230); window.KIOSK.typeDigit(d); } };

  // zoom: true = close-up on the touchscreen, false = the whole machine; view: '360' turns the 3-D model
  const STEPS = [
    {
      t: ['Meet the Zad station', 'هذه محطة زاد'],
      d: ['It stands next to the food trucks: order on the screen, collect your meal from the tray, return the container on the left. The window shows the clean containers inside.', 'توضع بجانب عربات الطعام: اطلب من الشاشة، استلم وجبتك من الأسفل، وأرجع العبوة من الجهة اليسرى. والنافذة تبيّن العبوات النظيفة اللي داخلها.'],
      hl: ['screen', 'wing', 'tray', 'stock'], zoom: false,
      async run() {
        window.KIOSK.resetStation();
        P.phoneNo = '55' + String(Math.floor(100000 + Math.random() * 899999));
        const u = ZAD.createUser({ name: isAr() ? 'ليلى (عرض)' : 'Layla (demo)', phone: P.phoneNo });
        P.uid = u.id;
        APP.rerender(); renderSms();
        await sleep(600);
      }
    },
    {
      t: ['See it from every side', 'شوفها من كل الجهات'],
      d: ['Front: ordering and pickup. Left: returns. Right: advertising panel. Back: service door, washing unit and the link to Zad HQ.', 'الأمام: الطلب والاستلام. اليسار: الإرجاع. اليمين: لوحة إعلانية. الخلف: باب الصيانة ووحدة الغسيل والربط مع مركز زاد.'],
      hl: [], zoom: false, view: '360',
      async run() { V.spin = true; spinLoop(); await sleep(7500); V.spin = false; }
    },
    {
      t: ['Three steel containers', 'ثلاث أنواع صحون'],
      d: ['Rectangular for burgers, shawarma, sandwiches and pasta · a round bowl for rice, salads and sauces · a mini container for cakes, tiramisu and cold desserts.', 'المستطيلة للبرغر والشاورما والساندويتشات والباستا · الصحن الدائري للرز والسلطات والصلصات · والصغيرة للكيك والتيراميسو والحلويات الباردة.'],
      hl: ['screen', 'stock'], zoom: true,
      async run() { window.KIOSK.resetStation(); window.KIOSK.go1('boxes'); await sleep(800); }
    },
    {
      t: ['Tap the screen to order', 'اضغط على الشاشة للطلب'],
      d: ['The screen opens on the food menu — every truck around the station in one place.', 'تفتح الشاشة على قائمة الأكل — كل العربات اللي حول المحطة في مكان واحد.'],
      hl: ['screen'], zoom: true,
      async run() { await sleep(500); window.KIOSK.startOrder(); }
    },
    {
      t: ['Swipe through the food', 'اسحب وشوف الأكل'],
      d: ['Burgers, pizza, pasta, shawarma, machboos, grills, seafood, salads, breakfast, sweets, fruit, drinks…', 'برجر، بيتزا، باستا، شاورما، مجبوس، مشاوي، بحري، سلطات، فطور، حلويات، فواكه، مشروبات…'],
      hl: ['screen'], zoom: true,
      async run() { for (let k = 0; k < 6; k++) { await sleep(900); window.KIOSK.shiftCat(1); } await sleep(900); window.KIOSK.setCat('Burgers'); }
    },
    {
      t: ['Pick your meal', 'اختر وجبتك'],
      d: ['Classic Smash Burger — QAR 25. The reusable container adds QAR 5, and the full QAR 5 comes back when you return it.', 'برجر كلاسيك بـ ٢٥ ريال. العبوة القابلة لإعادة الاستخدام +٥ ريال، ويرجع لك الـ٥ ريال كاملة عند الإرجاع.'],
      hl: ['screen'], zoom: true,
      async run() {
        const K = window.KIOSK;
        await sleep(700);
        K.K1.cart = {}; K.K1.cart[burger().id] = 1;
        APP.rerender();
        await sleep(1500);
        K.go1('pay', { payStep: 'phone' });
      }
    },
    {
      t: ['Type your mobile number', 'اكتب رقم جوالك'],
      d: ['No app to download: the stamps are saved on your mobile number, and Zad texts you your receipt and stamps by SMS.', 'بدون تطبيق: الأختام تنحفظ على رقم جوالك، وزاد يرسل لك الفاتورة والأختام برسالة SMS.'],
      hl: ['screen', 'phone'], zoom: true,
      async run() {
        await sleep(600);
        await typeNumber(P.phoneNo);
        await sleep(700);
        window.KIOSK.phoneGo();
      }
    },
    {
      t: ['Your stamp card', 'بطاقة أختامك'],
      d: ['The screen shows where you are: 5 stamps, and your 6th meal is QAR 5 off.', 'الشاشة توريك وين وصلت: ٥ أختام، والوجبة السادسة عليها خصم ٥ ريال.'],
      hl: ['screen'], zoom: true,
      async run() { await sleep(2600); window.KIOSK.K1.payStep = 'card'; APP.rerender(); }
    },
    {
      t: ['Pay QAR 30 by card', 'ادفع ٣٠ ريال بالبطاقة'],
      d: ['Card, Apple Pay or cash. Pay by card and the QAR 5 refund goes back to the card; pay cash and you get QAR 5 cash back. The receipt arrives by SMS. (Simulated — no real money.)', 'بطاقة أو Apple Pay أو كاش. إذا دفعت بالبطاقة ترجع لك الـ٥ ريال على البطاقة، وإذا دفعت كاش تاخذها كاش. والفاتورة توصلك برسالة. (محاكاة — بدون دفع حقيقي)'],
      hl: ['screen', 'pay', 'phone'], zoom: true,
      async run() {
        const K = window.KIOSK;
        await sleep(1300);
        K.pay('card');
        await waitFor(() => K.K1.screen === 'prep' || K.K1.screen === 'dispense' || K.K1.screen === 'error');
        P.orderId = K.K1.orderId;
      }
    },
    {
      t: ['Play while your meal heats', 'العب لين تتسخن وجبتك'],
      d: ['No boring wait: the screen shows how far along the meal is, plus a random mini-game — snake, colour sort, catch the food, memory or food pop. Then the meal and a steel cutlery set drop into the pick-up tray.', 'بدون انتظار ممل: الشاشة توريك وين وصلت وجبتك بالنسبة، ومعاها لعبة عشوائية — الثعبان، رتّب الألوان، التقط الأكل، الذاكرة أو فقّع الأكل. بعدين تنزل الوجبة وطقم ملاعق ستيل في درج الاستلام.'],
      hl: ['screen', 'tray'], zoom: true,
      async run() {
        const K = window.KIOSK;
        const tapper = setInterval(() => { if (K.K1.screen === 'prep') K.gameTap(); }, 1300);
        await waitFor(() => K.K1.screen === 'done' || K.K1.screen === 'error', 40000);
        clearInterval(tapper);
        const o = ZAD.order(P.orderId);
        P.cid = o ? o.containerIds[0] : null;
        await sleep(600);
      }
    },
    {
      t: ['One order at a time', 'طلب واحد بكل مرة'],
      d: ['The station takes no new order until you take your meal from the tray — so nobody else can grab it. Once the tray is empty, it opens for the next customer.', 'المكينة ما تستقبل طلب جديد إلا لما تاخذ طلبك من الدرج — عشان محد ياخذه غيرك. أول ما يفضى الدرج، تنفتح للزبون اللي بعدك.'],
      hl: ['tray', 'screen'], zoom: false,
      async run() {
        await sleep(2600);
        window.KIOSK.collect();
        await sleep(2600);
      }
    },
    {
      t: ['Finished? Scan the barcode', 'خلصت؟ امسح الباركود'],
      d: ['Every container has a barcode and serial number laser-engraved on the bottom. The red scanner reads it and the screen says: you can return it now.', 'كل عبوة محفور تحتها بالليزر باركود ورقم تسلسلي. الماسح الأحمر يقراه والشاشة تقول لك: تقدر ترجعها الحين.'],
      hl: ['wing', 'screen'], zoom: false,
      async run() { await sleep(700); if (P.cid) window.KIOSK.returnContainer(P.cid); await waitFor(() => window.KIOSK.K2.screen === 'verify', 5000); }
    },
    {
      t: ['Drop it in the slot', 'حطها في الفتحة'],
      d: ['Sensors confirm the container is really inside before any refund is made.', 'الحساسات تتأكد إن العبوة فعلًا داخل قبل أي استرداد.'],
      hl: ['slot'], zoom: false,
      async run() {
        const K = window.KIOSK;
        if (K.K2.screen !== 'verify') return;
        K.go2('insert');
        await sleep(1500);
        K.k2Sense();
        await waitFor(() => K.K2.screen === 'refund' || K.K2.screen === 'fail');
      }
    },
    {
      t: ['QAR 5 back + stamp 1', '٥ ريال ترجع + الختم الأول'],
      d: ['The deposit goes straight back to the card — and an SMS tells you: stamp 1 of 5.', 'التأمين يرجع على البطاقة فورًا — وتوصلك رسالة: الختم ١ من ٥.'],
      hl: ['phone'], zoom: false,
      async run() { await sleep(400); }
    },
    {
      t: ['Washed & sanitised inside', 'غسيل وتعقيم بالداخل'],
      d: ['Residue removal → wash → rinse → 82 °C sanitising → drying → inspection. Only then can it be used again.', 'إزالة البقايا ← غسيل ← شطف ← تعقيم ٨٢° ← تجفيف ← فحص. بعدها بس يرجع للاستخدام.'],
      hl: ['screen'], zoom: false,
      async run() {
        const K = window.KIOSK;
        if (K.K2.screen !== 'refund') return;
        K.go2('cleaning', { cleanStep: 0 });
        K.k2Clean();
        await waitFor(() => K.K2.screen === 'complete', 20000);
      }
    },
    {
      t: ['Every return = one stamp', 'كل إرجاع = ختم'],
      d: ['Let’s fast-forward four more meals: stamp 2, 3, 4, 5…', 'نسرّع أربع وجبات ثانية: الختم ٢، ٣، ٤، ٥…'],
      hl: ['phone'], zoom: false,
      async run() {
        window.KIOSK.resetStation();
        APP.rerender();
        for (let k = 0; k < 5; k++) {
          await sleep(1300);
          if (ZAD.loyalty(P.uid).stamps >= ZAD.db.config.rewardAfter) break;
          quickCycle(P.uid);
        }
        await sleep(800);
      }
    },
    {
      t: ['QAR 5 off the 6th meal', 'خصم ٥ ريال على السادسة'],
      d: ['With 5 stamps, the 6th meal is QAR 5 off: its return gives back the QAR 5 deposit plus QAR 5.', 'مع ٥ أختام، الوجبة السادسة عليها خصم ٥ ريال: لما ترجعها يرجع لك التأمين ٥ ريال + ٥ ريال خصم.'],
      hl: ['wing', 'screen', 'phone'], zoom: false,
      async run() {
        const K = window.KIOSK;
        const o = quickOrder(P.uid);
        P.cid = o.containerIds[0];
        await sleep(900);
        K.returnContainer(P.cid);
        await waitFor(() => K.K2.screen === 'verify', 5000);
        await sleep(1200);
        K.go2('insert');
        await sleep(1100);
        K.k2Sense();
        await waitFor(() => K.K2.screen === 'refund' || K.K2.screen === 'fail');
      }
    },
    {
      t: ['Offers by SMS', 'العروض برسالة SMS'],
      d: ['Because every customer is a mobile number, Zad and its partners can text them news — like a new restaurant joining Zad.', 'لأن كل زبون عندنا رقم جوال، زاد وشركاؤه يقدرون يرسلون لهم الجديد برسالة — مثل مطعم جديد انضم لزاد.'],
      hl: ['phone'], zoom: false,
      async run() {
        await sleep(900);
        ZAD.sendPromo('Zad: new on Zad 🎉 Sweet Dallah just joined — kunafa tiramisu 20% off this week at the Katara station.', 'زاد: جديد في زاد 🎉 انضم لنا Sweet Dallah — كنافة تيراميسو بخصم ٢٠٪ هالأسبوع في محطة كتارا.');
        await sleep(1500);
      }
    },
    {
      t: ['Partners see every machine', 'الشركاء يشوفون كل مكينة'],
      d: ['Food trucks have their own app, Zad Business: how many of each dish sold in every machine, what is left, and a push when something runs low — so they bring fresh food and refill.', 'عربات الأكل عندهم تطبيق خاص، زاد للأعمال: كم انباع من كل صنف في كل مكينة، وكم باقي، وتنبيه لما يقرب يخلص — عشان يجيبون أكل فرش ويعبّون.'],
      hl: ['biz', 'stock'], zoom: false,
      async run() {
        window.KIOSK.resetStation(); APP.rerender();
        openApp('biz', '#/biz');
        await sleep(3500);
      }
    },
    {
      t: ['Advertise with Zad', 'أعلن عندنا في زاد'],
      d: ['The ad screen is paid space: any café, shop or truck books it from the phone — a day, a week or a month — and their ad goes live on the station.', 'شاشة الإعلانات مساحة مدفوعة: أي مقهى أو محل أو عربة يحجزها من الجوال — يوم أو أسبوع أو شهر — وإعلانه يطلع على المحطة.'],
      hl: ['ads', 'biz'], zoom: false,
      async run() {
        openApp('biz', '#/biz-ads');
        await sleep(3000);
      }
    },
    {
      t: ['Help is one call away', 'المساعدة بمكالمة'],
      d: ['Any problem? The 24/7 hotline is printed on every station. Each machine is online and controlled from Zad HQ — stock, cleaning and faults.', 'صارت مشكلة؟ الخط الساخن ٢٤/٧ مكتوب على كل محطة. وكل جهاز متصل ونتحكم فيه من مركز زاد — المخزون والتنظيف والأعطال.'],
      hl: ['help'], zoom: false,
      async run() { window.KIOSK.resetStation(); APP.rerender(); await sleep(600); }
    },
    {
      t: ['Next: Zad Drinks (future idea)', 'الجاي: زاد للمشروبات (فكرة مستقبلية)'],
      d: ['The same loop for drinks: karak, hibiscus and cold drinks served in stainless-steel cups, returned to the machine, washed and used again.', 'نفس الفكرة للمشروبات: كرك وكركديه ومشروبات باردة في أكواب ستانلس ستيل، ترجّعها للمكينة، تنغسل وتنستخدم من جديد.'],
      hl: ['drinks'], zoom: false,
      async run() { await sleep(600); }
    },
    {
      t: ['Good food. Less waste.', 'أكل طيب. نفايات أقل.'],
      d: ['The stamp card starts again and the loop goes on. Zad — reusable packaging as a service.', 'بطاقة الأختام تبدأ من جديد والدورة تستمر. زاد — التغليف القابل لإعادة الاستخدام كخدمة.'],
      hl: ['slogan', 'phone'], zoom: false,
      async run() { await sleep(600); }
    }
  ];

  function hlClasses() {
    if (!P.on || P.i < 0) return '';
    return STEPS[P.i].hl.map((h) => 'hl-' + h).join(' ');
  }
  function applyHl() {
    const m = document.getElementById('sc-machine');
    if (m) m.className = hlClasses();
    const sc = document.querySelector('.showcase');
    if (sc) sc.classList.toggle('presenting', P.on);
    const hl = P.on && P.i >= 0 ? STEPS[P.i].hl : [];
    const dk = document.querySelector('.drinks-col');
    if (dk) dk.classList.toggle('hl', hl.includes('drinks'));
    const pc = document.querySelector('.phone-col.cust');
    if (pc) pc.classList.toggle('hl', hl.includes('phone'));
    const pb = document.querySelector('.phone-col.biz');
    if (pb) pb.classList.toggle('hl', hl.includes('biz'));
  }

  async function runStep(i) {
    if (i < 0 || i >= STEPS.length || P.busy) return;
    const run = P.run;
    P.i = i; P.busy = true;
    const st = STEPS[i];
    V.spin = false;
    if (st.view === '360') { Z.on = false; V.mode = '360'; } else if (V.mode !== 'machine') V.mode = 'machine';
    applyHl(); APP.rerender();
    if (st.zoom !== undefined && st.view !== '360') { zoomTo(st.zoom); await sleep(st.zoom ? 750 : 400); }
    try { await STEPS[i].run(); } catch (e) { UI.toast(e.message, 'error'); }
    if (run !== P.run) return; // restarted meanwhile
    P.busy = false;
    APP.rerender();
    if (P.auto && i < STEPS.length - 1) {
      await sleep(STEPS[i].hold || 2800);
      if (run === P.run && P.auto && P.i === i && !P.busy) runStep(i + 1);
    } else if (i === STEPS.length - 1) { P.auto = false; APP.rerender(); }
  }

  UI.act({
    presStart() { phoneBigClose(); openApp('biz', '#/biz'); try { ZAD.restockTruck('T-DUNE', 'M1-KAT'); } catch (e) { /* ignore */ } P.on = true; P.run++; P.busy = false; P.i = -1; runStep(0); },
    presNext() { if (!P.busy) runStep(P.i + 1); },
    presAuto() { P.auto = !P.auto; APP.rerender(); if (P.auto && !P.busy && P.i < STEPS.length - 1) runStep(P.i + 1); },
    presRestart() { window.KIOSK.stop(); V.spin = false; Z.on = false; P.run++; P.busy = false; P.auto = false; P.i = -1; runStep(0); },
    presExit() { window.KIOSK.stop(); P.run++; P.on = false; P.busy = false; P.auto = false; P.i = -1; V.spin = false; V.mode = 'machine'; window.KIOSK.resetStation(); Z.on = false; applyHl(); APP.rerender(); }
  });

  function presPanel() {
    const ar = isAr();
    if (!P.on) {
      return `<div class="pres pres-start" ${ar ? 'dir="rtl"' : ''}>
        <button class="btn btn-lime btn-lg" data-act="presStart">▶ ${ar ? 'ابدأ العرض' : 'Start presentation'}</button>
        <span class="pres-intro">${ar ? 'يعرض الطلب واللعبة والإرجاع والأختام خطوة بخطوة — أو جرّب المحطة بنفسك، والإصبع 👆 يوريك وين تضغط.' : 'Walks you through ordering, the game, returning and SMS stamps step by step — or try the station yourself: the 👆 finger shows you where to tap.'}</span>
        <button class="btn btn-sm btn-ghost" data-act="hintToggle">👆 ${HINT.off ? (ar ? 'شغّل الإرشاد' : 'Show hints') : (ar ? 'أخفِ الإرشاد' : 'Hide hints')}</button>
      </div>`;
    }
    const s = STEPS[Math.max(0, P.i)];
    const last = P.i >= STEPS.length - 1;
    return `<div class="pres" ${ar ? 'dir="rtl"' : ''}>
      <div class="pres-num">${P.i + 1}<span>/${STEPS.length}</span></div>
      <div class="pres-text"><h3>${esc(s.t[ar ? 1 : 0])}</h3><p>${esc(s.d[ar ? 1 : 0])}</p>
        <div class="pres-dots">${STEPS.map((_, k) => `<i class="${k < P.i ? 'done' : k === P.i ? 'now' : ''}"></i>`).join('')}</div></div>
      <div class="pres-ctl">
        <button class="btn btn-sm btn-ghost" data-act="presRestart" title="Restart">↺</button>
        <button class="btn btn-sm btn-ghost" data-act="presAuto">${P.auto ? (ar ? '❚❚ إيقاف' : '❚❚ Pause') : (ar ? '▶ تلقائي' : '▶ Auto')}</button>
        <button class="btn btn-primary" data-act="presNext" ${P.busy || last ? 'disabled' : ''}>${P.busy ? '…' : ar ? 'التالي ←' : 'Next →'}</button>
        <button class="btn btn-sm btn-ghost" data-act="presExit" title="Exit">✕</button>
      </div>
    </div>`;
  }

  /* ---------- market scene ---------- */
  const SCENE = `<svg class="market-bg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="zsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D8E8EE"/><stop offset=".62" stop-color="#F4F2E9"/></linearGradient>
      <linearGradient id="zfloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7E2D3"/><stop offset="1" stop-color="#DCD5C2"/></linearGradient>
      <filter id="zblur"><feGaussianBlur stdDeviation="3.5"/></filter>
      <filter id="zblur2"><feGaussianBlur stdDeviation="1.6"/></filter>
    </defs>
    <rect width="1600" height="1000" fill="url(#zsky)"/>
    <g fill="#BFD0D8" opacity=".55" filter="url(#zblur)">
      <rect x="170" y="150" width="62" height="500"/><rect x="250" y="230" width="86" height="420"/><rect x="350" y="300" width="50" height="350"/>
      <rect x="1180" y="200" width="70" height="450"/><rect x="1270" y="110" width="88" height="540"/><ellipse cx="1430" cy="330" rx="42" ry="260"/><rect x="1490" y="260" width="60" height="390"/>
    </g>
    <path d="M0 250 Q 400 330 800 250 T 1600 250" stroke="#8E8A78" stroke-width="2" fill="none" opacity=".6"/>
    <g fill="#FFE7A3">${Array.from({ length: 16 }, (_, i) => { const x = 50 + i * 100; const y = 250 + Math.sin((x / 1600) * Math.PI * 2) * 38; return `<circle cx="${x}" cy="${y + 10}" r="6" opacity=".9"/>`; }).join('')}</g>
    <rect y="640" width="1600" height="360" fill="url(#zfloor)"/>
    <g stroke="#D3CBB6" stroke-width="2" opacity=".7"><path d="M0 760 H1600M0 860 H1600"/><path d="M800 640 L200 1000M800 640 L1400 1000M800 640 L800 1000"/></g>
    <g fill="#7FA067" opacity=".9"><circle cx="40" cy="60" r="120"/><circle cx="190" cy="0" r="100"/><circle cx="0" cy="200" r="90"/><circle cx="1570" cy="70" r="130"/><circle cx="1450" cy="0" r="90"/></g>
    <g fill="#9CBB83" opacity=".85"><circle cx="120" cy="120" r="60"/><circle cx="1500" cy="140" r="70"/></g>
    <g transform="translate(1440,640)"><rect x="0" y="90" width="110" height="120" rx="10" fill="#E9E5DA"/><g fill="#7FA067"><circle cx="30" cy="70" r="40"/><circle cx="80" cy="50" r="45"/><circle cx="55" cy="20" r="35"/></g></g>
  </svg>`;

  /* ================================================================
   * ZOOM: tap the station's screen to move in close; "full machine" moves back out
   * ================================================================ */
  const Z = { on: false, tf: '' };
  function computeTf() {
    const stage = document.querySelector('.zoom-stage');
    const scr = stage && stage.querySelector('.st-screen');
    if (!scr) return '';
    const prev = stage.style.transform; const prevT = stage.style.transition;
    stage.style.transition = 'none'; stage.style.transform = 'none';
    const st = stage.getBoundingClientRect(); const r = scr.getBoundingClientRect();
    stage.style.transform = prev; void stage.offsetWidth; stage.style.transition = prevT;
    const k = stage.offsetWidth / st.width;
    const sx = (r.left - st.left) * k; const sy = (r.top - st.top) * k; const sw = r.width * k; const sh = r.height * k;
    const W = stage.offsetWidth; const H = stage.offsetHeight;
    const s = Math.min(W / sw, H / sh) * 0.96;
    return `translate(${(W / 2 - s * (sx + sw / 2)).toFixed(1)}px, ${(H / 2 - s * (sy + sh / 2)).toFixed(1)}px) scale(${s.toFixed(3)})`;
  }
  function zoomTo(on) {
    if (V.mode !== 'machine') { V.mode = 'machine'; APP.rerender(); }
    const stage = document.querySelector('.zoom-stage');
    const vp = document.querySelector('.zoom-vp');
    if (!stage || !vp) { Z.on = on; return; }
    if (on && !Z.on) Z.tf = computeTf();
    if (on === Z.on) return;
    Z.on = on;
    stage.style.transition = 'transform .7s cubic-bezier(.4,0,.2,1)';
    if (on) vp.classList.add('zoomed');
    stage.style.transform = on ? Z.tf : 'none';
    setTimeout(() => { if (Z.on === on) APP.rerender(); }, 720);
  }
  /* ---------- two phones: the customer app, and Zad Business for the food partners ---------- */
  const appSrc = (app, hash) => `index.html?embed=1${app === 'biz' ? '&app=biz' : ''}${hash || (app === 'biz' ? '#/biz' : '#/wallet')}`;
  function openApp(app, hash) { if (hash) (app === 'biz' ? bizPhone : phone)({ zad: 'nav', hash }); }
  // enlarge one phone on its own: a big copy of the same app opens on top, on the same page (shared live data)
  function phoneBig(which) {
    phoneBigClose();
    if (which === 'sms') {
      const el = document.createElement('div');
      el.className = 'phone-big'; el.dataset.which = 'sms';
      el.innerHTML = `<div class="pb-inner"><div class="pb-label">${isAr() ? 'جوال الزبون · رسائل SMS' : "Customer's phone · SMS"}</div>
        <div class="phone-device"><div class="notch"></div><div class="phone-screen"><div class="sms-app" id="sms-big">${smsInner()}</div></div></div>
        <button class="btn btn-primary" data-act="phoneBigClose">✕ ${isAr() ? 'رجوع للمكينة' : 'Back to the machine'}</button></div>`;
      el.addEventListener('click', (e) => { if (e.target === el) phoneBigClose(); });
      document.body.appendChild(el);
      const fit = () => { const s = Math.min(1.35, (window.innerHeight - 110) / 662); el.querySelector('.phone-device').style.zoom = String(Math.floor(s * 100) / 100); };
      fit(); el._fit = fit; window.addEventListener('resize', fit);
      return;
    }
    const small = document.getElementById(which === 'biz' ? 'biz-frame' : 'phone-frame');
    let hash = '';
    try { hash = small.contentWindow.location.hash; } catch (e) { /* ignore */ }
    const app = which === 'biz' ? 'biz' : 'customer';
    const el = document.createElement('div');
    el.className = 'phone-big';
    el.innerHTML = `<div class="pb-inner"><div class="pb-label">${which === 'biz' ? (isAr() ? 'تطبيق الشركاء · زاد للأعمال' : 'Partner app · Zad Business') : (isAr() ? 'تطبيق الزباين' : 'Customer app')}</div>
      <div class="phone-device"><div class="notch"></div><div class="phone-screen"><iframe id="big-${which === 'biz' ? 'biz' : 'cust'}" src="${appSrc(app, hash)}" title="Enlarged phone"></iframe></div></div>
      <button class="btn btn-primary" data-act="phoneBigClose">✕ ${isAr() ? 'رجوع للمكينة' : 'Back to the machine'}</button></div>`;
    el.addEventListener('click', (e) => { if (e.target === el) phoneBigClose(); });
    document.body.appendChild(el);
    const fit = () => { const s = Math.min(1.35, (window.innerHeight - 110) / 662); el.querySelector('.phone-device').style.zoom = String(Math.floor(s * 100) / 100); };
    fit(); el._fit = fit; window.addEventListener('resize', fit);
    el.dataset.which = which;
  }
  function phoneBigClose() {
    const el = document.querySelector('.phone-big');
    if (!el) return;
    // carry the page the user reached back to the small phone
    const big = el.querySelector('iframe');
    let hash = '';
    try { hash = big ? big.contentWindow.location.hash : ''; } catch (e) { /* ignore */ }
    window.removeEventListener('resize', el._fit);
    el.remove();
    if (hash && el.dataset.which !== 'sms') (el.dataset.which === 'biz' ? bizPhone : phone)({ zad: 'nav', hash });
  }

  /* ---------- the customer's phone: no app, just text messages from Zad ---------- */
  const fmtNo = (p) => `+974 ${String(p).slice(0, 4)} ${String(p).slice(4)}`;
  function smsThread() {
    const all = ZAD.db.sms || [];
    let ph = P.on && P.phoneNo ? P.phoneNo : '';
    if (!ph) { const own = all.filter((m) => m.kind !== 'promo'); ph = (own[own.length - 1] || all[all.length - 1] || {}).phone || ''; }
    return { ph, msgs: ph ? all.filter((m) => m.phone === ph).slice(-9) : [] };
  }
  function smsInner() {
    const ar = isAr();
    const { ph, msgs } = smsThread();
    const fmtT = (ts) => new Date(ts).toLocaleTimeString(ar ? 'ar-QA' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
    return `<div class="sms-status"><b>9:41</b><span>●●● 5G ▮</span></div>
      <div class="sms-head"><span class="sms-av">${UI.leafMark(20, '#fff')}</span><div><b>ZAD</b><span>${ar ? 'رسالة نصية' : 'Text message'}</span></div></div>
      <div class="sms-list" ${ar ? 'dir="rtl"' : ''}>
        ${ph ? `<div class="sms-to">${ar ? 'إلى' : 'To'} <span dir="ltr">${fmtNo(ph)}</span></div>` : ''}
        ${msgs.length ? msgs.map((m, i) => `<div class="sms-msg k-${m.kind} ${i === msgs.length - 1 ? 'new' : ''}"><div>${esc(ar ? m.ar : m.en)}</div><span>${fmtT(m.at)}</span></div>`).join('')
          : `<div class="sms-empty">📱<b>${ar ? 'بدون تطبيق' : 'No app needed'}</b>${ar ? 'اكتب رقم جوالك في المحطة — الفاتورة والأختام والعروض توصلك هنا برسالة SMS.' : 'Type your mobile number at the station — your receipt, stamps and offers arrive here by SMS.'}</div>`}
      </div>
      <div class="sms-input"><span>${ar ? 'رسالة نصية' : 'Text message'}</span><i>↑</i></div>`;
  }
  let smsSig = '';
  function renderSms(force) {
    const all = ZAD.db.sms || [];
    const sig = `${all.length}|${all.length ? all[all.length - 1].id : ''}|${P.on ? P.phoneNo : ''}`;
    if (!force && sig === smsSig) return;
    smsSig = sig;
    ['sms-screen', 'sms-big'].forEach((id) => {
      const el = document.getElementById(id); if (!el) return;
      el.innerHTML = smsInner();
      const l = el.querySelector('.sms-list'); if (l) l.scrollTop = l.scrollHeight;
    });
  }
  ZAD.on(() => setTimeout(() => { if (/^#\/showcase/.test(location.hash)) renderSms(); }, 40));

  /* ---------- future idea: Zad Drinks, steel cups for karak, hibiscus and cold drinks ---------- */
  function steelCup(w) {
    const h = Math.round(w * 1.3);
    return `<svg width="${w}" height="${h}" viewBox="0 0 40 52" aria-hidden="true"><defs><linearGradient id="cupg" x1="0" x2="1"><stop offset="0" stop-color="#8E979A"/><stop offset=".45" stop-color="#F3F6F7"/><stop offset="1" stop-color="#7F888B"/></linearGradient></defs>
      <rect x="6" y="3" width="28" height="7" rx="3" fill="#2E3A2B"/><path d="M7 10h26l-3 38a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="url(#cupg)" stroke="#6E777A" stroke-width=".8"/>
      <rect x="9" y="24" width="22" height="8" fill="#3D5A33"/><text x="20" y="30.5" font-size="5.5" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">ZAD</text></svg>`;
  }
  function drinksMachine() {
    const ar = isAr();
    const drinks = [['☕', ar ? 'كرك' : 'Karak', ar ? 'حار' : 'Hot', '#C98A3A'], ['🌺', ar ? 'كركديه' : 'Hibiscus', ar ? 'بارد' : 'Cold', '#B23A5A'], ['🍋', ar ? 'ليمون نعناع' : 'Lemon mint', ar ? 'بارد' : 'Cold', '#7FA03A'], ['🫖', ar ? 'شاي حليب' : 'Milk tea', ar ? 'حار' : 'Hot', '#9A6B3A']];
    return `<div class="drinks-col">
      <div class="phone-label future">✨ ${ar ? 'فكرة مستقبلية' : 'Future idea'}</div>
      <div class="dk" data-act="drinksInfo" title="${ar ? 'زاد للمشروبات' : 'Zad Drinks'}">
        <div class="dk-ribbon">${ar ? 'قريبًا' : 'Coming soon'}</div>
        <div class="dk-head">${UI.logo({ size: 22 })}<b>${ar ? 'مشروبات' : 'Drinks'}</b></div>
        <div class="dk-screen">${drinks.map(([e, n, k, c]) => `<div class="dk-drink"><span class="dk-ic" style="background:${c}">${e}</span><b>${n}</b><i>${k}</i></div>`).join('')}</div>
        <div class="dk-window"><span>${ar ? 'أكواب ستيل نظيفة' : 'Clean steel cups'}</span><div class="dk-cups">${Array.from({ length: 5 }, () => steelCup(22)).join('')}</div></div>
        <div class="dk-outlet"><div class="dk-pour"></div>${steelCup(34)}<span>${ar ? 'استلم مشروبك' : 'Collect your drink'}</span></div>
        <div class="dk-return"><div class="dk-slot"></div><span>♻ ${ar ? 'رجّع الكوب' : 'Return cup'} · <b>${ar ? '٢ ر.ق ترجع' : 'QAR 2 back'}</b></span></div>
      </div>
      <div class="dk-cap">${ar ? 'أكواب ستانلس ستيل بدل الكاسات البلاستيك والورق' : 'Stainless-steel cups instead of plastic & paper cups'}</div>
    </div>`;
  }
  UI.act({
    drinksInfo() {
      const ar = isAr();
      UI.modal(`<div class="stack" ${ar ? 'dir="rtl"' : ''} style="gap:10px;max-width:420px">
        <div class="row" style="gap:10px">${steelCup(40)}<div><h3 style="margin:0">${ar ? 'زاد للمشروبات — فكرة مستقبلية' : 'Zad Drinks — a future idea'}</h3><span class="small muted">${ar ? 'مو جزء من النموذج الحالي' : 'Not part of the current prototype'}</span></div></div>
        <p style="margin:0">${ar ? 'مكينة ثانية بنفس فكرة زاد، بس للمشروبات: كرك، كركديه، شاي حليب ومشروبات باردة. كل مشروب يطلع في كوب ستانلس ستيل بدل الكاسة البلاستيك أو الورق.' : 'A second machine with the same Zad loop, for drinks: karak, hibiscus, milk tea and cold drinks. Every drink comes in a stainless-steel cup instead of a plastic or paper cup.'}</p>
        <ol style="margin:0;padding-inline-start:20px">${(ar ? ['اطلب مشروبك واكتب رقم جوالك', 'يطلع في كوب ستيل نظيف', 'رجّع الكوب لنفس المكينة وتسترد التأمين وتاخذ ختم', 'الكوب ينغسل ويتعقم داخل المكينة'] : ['Order your drink and type your mobile number', 'It comes out in a clean steel cup', 'Return the cup to the machine — deposit back + a stamp', 'The cup is washed and sanitised inside']).map((x) => `<li>${x}</li>`).join('')}</ol>
        <button class="btn btn-primary" data-act="closeModal">${ar ? 'تمام' : 'OK'}</button></div>`);
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') phoneBigClose(); });
  UI.act({ phoneBig(el) { phoneBig(el.dataset.which); }, phoneBigClose() { phoneBigClose(); } });
  window.SHOWCASE = { zoom: zoomTo, openApp, get presenting() { return P.on; } };
  // every button on the screen works straight away; touching the screen of the far-away machine also moves the camera in
  window.addEventListener('click', (e) => {
    if (!/^#\/showcase/.test(location.hash) || P.on || !e.target.closest) return;
    const btn = e.target.closest('[data-act]');
    const act = btn ? btn.dataset.act : '';
    // returns happen on the left side of the machine, so the camera pulls back to show the scanner and the slot
    if (act === 'k2Insert' || act === 'stReturn') { if (Z.on) setTimeout(() => zoomTo(false), 60); return; }
    if (Z.on || /^k2/.test(act)) return;
    if (e.target.closest('.zoom-vp .st-screen')) setTimeout(() => zoomTo(true), 60);
  });

  /* ================================================================
   * 360° VIEW: a 3-D model of the station you can drag around
   * ================================================================ */
  const V = { mode: 'machine', ry: -28, rx: -8, spin: false };
  function face(cls, w, h, tf, inner) { return `<div class="f3 ${cls}" style="width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;transform:${tf}">${inner || ''}</div>`; }
  function box(cls, w, h, d, x, y, z, faces) {
    faces = faces || {};
    return `<div class="b3 ${cls}" style="transform:translate3d(${x}px,${y}px,${z}px)">
      ${face('front', w, h, `translateZ(${d / 2}px)`, faces.front)}
      ${face('back', w, h, `rotateY(180deg) translateZ(${d / 2}px)`, faces.back)}
      ${face('right', d, h, `rotateY(90deg) translateZ(${w / 2}px)`, faces.right)}
      ${face('left', d, h, `rotateY(-90deg) translateZ(${w / 2}px)`, faces.left)}
      ${face('top', w, d, `rotateX(90deg) translateZ(${h / 2}px)`, faces.top)}
      ${face('bottom', w, d, `rotateX(-90deg) translateZ(${h / 2}px)`, '')}
    </div>`;
  }
  function model3d() {
    const ar = isAr();
    const ad = (ZAD.activeAds()[0]) || { business: 'Advertise here', message: 'Book this panel at any station' };
    const food = ['🍔', '🍕', '🍝', '🌯', '🍛', '🥗', '🍰', '🍉'];
    const n = ZAD.cleanAt('M1-KAT').length;
    const front = `<div class="m-status"><span class="led"></span>Zad HQ<span style="flex:1"></span><span class="st-help">☎ 800 9232</span></div>
      <div class="m-logo">${UI.logo({ size: 40 })}</div>
      <div class="m-ad"><b>${esc(ar && ad.businessAr ? ad.businessAr : ad.business)}</b><span>${esc(ar && ad.messageAr ? ad.messageAr : ad.message)}</span></div>
      <div class="m-row"><div class="m-screen"><div class="m-scr-head">${ar ? 'شو تبي تاكل؟' : 'What would you like?'}</div><div class="m-food">${food.map((f) => `<span>${f}</span>`).join('')}</div><div class="m-btn">${ar ? 'ابدأ الطلب' : 'Start order'}</div></div>
        <div class="m-side"><div class="m-scan"></div><div class="m-tap">${icon.nfc}</div><div class="m-glass">${Array.from({ length: Math.min(n, 7) }, () => '<i></i>').join('')}</div></div></div>
      <div class="m-tray"><i></i><span>${ar ? 'استلم طعامك هنا' : 'Collect your food here'}</span></div>
      <div class="m-lower"><span>🌿 ${ar ? 'اصنع الفرق… وجبة بوجبة' : 'Make a difference, one meal at a time.'}</span><div class="m-vents"></div></div>`;
    const right = `<div class="m-poster"><div class="m-vlogo">${UI.logo({ size: 34 })}</div>
      <div class="m-adpanel"><span class="ad-badge">${ar ? 'إعلان' : 'AD'}</span><b>${esc(ar && ad.businessAr ? ad.businessAr : ad.business)}</b><span>${esc(ar && ad.messageAr ? ad.messageAr : ad.message)}</span></div>
      <div class="m-slogan">${ar ? 'رجعة صغيرة… أثر كبير' : 'Small return. Big impact.'}</div>
      <div class="m-qr">${UI.qr('https://zad.qa/app', { size: 64 })}<span>${ar ? 'امسح للقائمة والعروض' : 'Scan for menu & offers'}</span></div>
      <div class="st-help">☎ ${ar ? 'الخط الساخن' : 'Hotline'} 800 9232</div></div>`;
    const back = `<div class="m-back"><div class="m-door"><div class="m-handle"></div><b>${ar ? 'باب الصيانة' : 'Service door'}</b><span>${ar ? 'تعبئة العبوات النظيفة' : 'Clean container loading'}</span></div>
      <div class="m-vents"></div>
      <div class="m-plate"><span class="led"></span><b>${ar ? 'متصل بمركز زاد' : 'Connected to Zad HQ'}</b><span>Unit KAT-01 · ${ar ? 'مراقبة عن بُعد' : 'remote monitored'}</span></div>
      <div class="m-ports"><i></i><i></i><i></i><span>${ar ? 'كهرباء · ماء · تصريف' : 'Power · Water · Drain'}</span></div></div>`;
    const wingFront = `<div class="w-front"><b>${ar ? 'أرجع العبوة هنا' : 'Return container here'}</b><div class="w-scanner on"><div class="glass"></div>${ar ? 'امسح الباركود' : 'Scan barcode'}</div><div class="w-slot"></div><ol><li>${ar ? 'امسح الباركود' : 'Scan barcode'}</li><li>${ar ? 'أدخل' : 'Insert'}</li><li>${ar ? 'استرد ٤ ريال' : 'Get QAR 4'}</li></ol></div>`;
    const wingLeft = `<div class="w-left"><div class="m-recycle">${icon.recycle}</div><b>${ar ? 'كل عبوة ترجعها خطوة لقطر أخضر' : 'Every return is a step toward a greener Qatar.'}</b><span>${ar ? 'أرجع عبوتك 🌍' : 'Return your container 🌍'}</span></div>`;
    const wingBack = `<div class="m-back"><div class="m-door small"><div class="m-handle"></div><b>${ar ? 'وحدة الغسيل والتعقيم' : 'Washing & sanitising unit'}</b><span>82 °C</span></div><div class="m-vents"></div></div>`;
    return `<div class="m3d-wrap" data-m3d="1">
      <div class="m3d-floor"></div>
      <div class="m3d" id="m3d" style="transform:rotateX(${V.rx}deg) rotateY(${V.ry}deg)">
        ${box('body', 420, 740, 260, 40, -30, 0, { front, right, back, left: '<div class="m-vents side"></div>', top: '' })}
        ${box('wing', 170, 480, 220, -255, 100, 30, { front: wingFront, left: wingLeft, back: wingBack, right: '', top: '' })}
        ${box('base', 640, 26, 300, -40, 353, 0, {})}
      </div>
      <div class="m3d-hint">${ar ? '↔ اسحب لتدوير المحطة' : '↔ Drag to turn the station'}</div>
    </div>
    <div class="m3d-ctl">
      ${[['front', -28, ar ? 'الأمام' : 'Front'], ['left', 62, ar ? 'جهة الإرجاع' : 'Return side'], ['back', 180, ar ? 'الخلف' : 'Back'], ['right', -100, ar ? 'جهة الإعلان' : 'Ad side']].map(([k, a, l]) => `<button class="btn btn-sm btn-ghost" data-act="m3dTo" data-a="${a}">${l}</button>`).join('')}
      <button class="btn btn-sm ${V.spin ? 'btn-primary' : 'btn-ghost'}" data-act="m3dSpin">⟳ ${ar ? 'دوران تلقائي' : 'Auto-rotate'}</button>
    </div>`;
  }
  function setRot(anim) {
    const m = document.getElementById('m3d');
    if (!m) return;
    m.style.transition = anim ? 'transform .9s cubic-bezier(.4,0,.2,1)' : 'none';
    m.style.transform = `rotateX(${V.rx}deg) rotateY(${V.ry}deg)`;
  }
  let spinning = false;
  function spinLoop() {
    if (spinning) return;
    spinning = true;
    let last = performance.now();
    const tick = (t) => {
      if (!V.spin || V.mode !== '360') { spinning = false; return; }
      V.ry += (t - last) * 0.045; last = t; setRot(false);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  (function drag() {
    let x0 = null; let y0 = 0;
    document.addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('[data-m3d]')) { x0 = e.clientX; y0 = e.clientY; V.spin = false; e.preventDefault(); } });
    document.addEventListener('pointermove', (e) => {
      if (x0 == null) return;
      V.ry += (e.clientX - x0) * 0.5; V.rx = Math.max(-35, Math.min(20, V.rx - (e.clientY - y0) * 0.25));
      x0 = e.clientX; y0 = e.clientY; setRot(false);
    });
    document.addEventListener('pointerup', () => { x0 = null; });
  })();

  UI.act({
    scView(el) { V.mode = el.dataset.v; V.spin = false; if (V.mode === '360') Z.on = false; APP.rerender(); },
    scZoomOut() { zoomTo(false); },
    scZoomIn() { zoomTo(true); },
    m3dTo(el) { V.spin = false; const a = Number(el.dataset.a); V.ry = a + Math.round((V.ry - a) / 360) * 360; V.rx = -8; setRot(true); },
    m3dSpin() { V.spin = !V.spin; APP.rerender(); if (V.spin) spinLoop(); }
  });

  function machinePart() {
    const ar = isAr();
    const tabs = `<div class="sc-views"><button class="${V.mode === 'machine' ? 'on' : ''}" data-act="scView" data-v="machine">▦ ${ar ? 'الماكينة' : 'Machine'}</button><button class="${V.mode === '360' ? 'on' : ''}" data-act="scView" data-v="360">⟳ 360°</button></div>`;
    if (V.mode === '360') return `${presPanel()}${tabs}${model3d()}`;
    return `${presPanel()}${tabs}
      <div class="zoom-vp ${Z.on ? 'zoomed' : ''}">
        <div class="zoom-stage" style="transform:${Z.on ? Z.tf : 'none'}">${window.KIOSK.stationMachine()}</div>
        ${Z.on ? `<button class="zoom-out btn btn-sm" data-act="scZoomOut">⤢ ${ar ? 'الماكينة كاملة' : 'Full machine'}</button>` : `<button class="zoom-out btn btn-sm" data-act="scZoomIn">🔍 ${ar ? 'كبّر الشاشة' : 'Zoom in on the screen'}</button>`}
      </div>
      ${lastLink ? `<div class="sc-link on"><span class="dot"></span>${esc(lastLink.text)}</div>` : ''}`;
  }

  // Scale the whole scene so the station, the phone and the presentation panel fit on one screen (laptop / projector)
  function fitToScreen() {
    const el = document.querySelector('.showcase');
    if (!el) return;
    el.style.zoom = '';
    if (window.innerWidth <= 980) return;
    const bar = document.querySelector('.demo-bar');
    const avail = window.innerHeight - (bar ? bar.offsetHeight : 44) - 40;
    const z = Math.max(0.3, Math.min(1, avail / el.scrollHeight, (window.innerWidth - 24) / el.scrollWidth));
    el.style.zoom = String(Math.floor(z * 100) / 100);
    if (Z.on) { const stage = document.querySelector('.zoom-stage'); if (stage) { stage.style.transform = 'none'; Z.tf = computeTf(); stage.style.transform = Z.tf; } }
  }
  window.addEventListener('resize', () => { if (/^#\/showcase/.test(location.hash)) fitToScreen(); });

  VIEWS.showcase = {
    iface: 'kiosk', title: 'Machine + Phone',
    partialId: 'sc-machine',
    partial: machinePart,
    after() { renderSms(true); fitToScreen(); setTimeout(fitToScreen, 400); },
    enter() { window.KIOSK.showcase = true; window.KIOSK.resetStation(); Z.on = false; V.mode = 'machine'; V.spin = false; },
    leave() { window.KIOSK.showcase = false; window.KIOSK.stop(); P.run++; P.on = false; P.auto = false; P.busy = false; V.spin = false; },
    render() {
      return `<div class="showcase-page">${SCENE}<div class="wrap-wide showcase ${P.on ? 'presenting' : ''}">
        <div id="sc-machine" class="${hlClasses()}">${machinePart()}</div>
        <div class="phones">
          ${drinksMachine()}
          <div class="phone-col cust ${P.on && P.i >= 0 && STEPS[P.i].hl.includes('phone') ? 'hl' : ''}">
            <div class="phone-label">${icon.user} ${isAr() ? 'جوال الزبون · SMS بدون تطبيق' : "Customer's phone · SMS, no app"}</div>
            <div class="phone-device"><div class="notch"></div><div class="phone-screen"><div class="sms-app" id="sms-screen">${smsInner()}</div></div></div>
            <button class="btn btn-sm phone-zoom" data-act="phoneBig" data-which="sms">🔍 ${isAr() ? 'كبّر الجوال' : 'Enlarge phone'}</button>
          </div>
          <div class="phone-col biz ${P.on && P.i >= 0 && STEPS[P.i].hl.includes('biz') ? 'hl' : ''}">
            <div class="phone-label">${icon.truck} ${isAr() ? 'تطبيق الشركاء (عربات الأكل)' : 'Partner app · food trucks'}</div>
            <div class="phone-device"><div class="notch"></div><div class="phone-screen"><iframe id="biz-frame" src="${appSrc('biz')}" title="Zad Business app on a phone"></iframe></div></div>
            <button class="btn btn-sm phone-zoom" data-act="phoneBig" data-which="biz">🔍 ${isAr() ? 'كبّر الجوال' : 'Enlarge phone'}</button>
          </div>
        </div>
      </div></div>`;
    }
  };

  /* ---------- "tap here" finger: shows visitors the next thing to press on the station ---------- */
  const HINT = { off: false, el: null, key: '' };
  try { HINT.off = localStorage.getItem('zad_hints') === 'off' || /[?&]nohints/.test(location.search); } catch (e) { /* ignore */ }
  const visible = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
  function hintTarget() {
    const ar = isAr();
    const tray = document.querySelector('.st-tray.waiting');
    if (visible(tray)) return { el: tray, text: ar ? 'خذ طلبك من هنا' : 'Take your meal here' };
    const scr = document.querySelector('.st-screen .screen');
    if (!scr) return null;
    const ok = (el) => el && !el.disabled && visible(el);
    const prim = [...scr.querySelectorAll('.scr-foot .btn-primary, .scr-body .btn-primary')].filter(ok);
    const stOrder = scr.querySelector('[data-act="stOrder"]');
    if (ok(stOrder)) return { el: stOrder, text: ar ? 'اضغط هنا للطلب' : 'Tap here to order' };
    const tiles = [...scr.querySelectorAll('[data-act="k1Truck"], [data-act="k1Add"]')].filter(ok);
    if (prim.length) return { el: prim[prim.length - 1], text: ar ? 'اضغط هنا' : 'Tap here' };
    if (tiles.length) return { el: tiles[0], text: ar ? 'اختر من هنا' : 'Pick one' };
    const key = [...scr.querySelectorAll('.keypad button, [data-act^="k1Key"], [data-act="k1Digit"]')].filter(ok)[0];
    if (key) return { el: key, text: ar ? 'اكتب رقم جوالك' : 'Type your mobile number' };
    return null;
  }
  function placeHint() {
    if (!HINT.el) {
      HINT.el = document.createElement('div');
      HINT.el.className = 'tap-hint';
      HINT.el.setAttribute('aria-hidden', 'true');
      HINT.el.innerHTML = '<span class="tap-ring"></span><span class="tap-finger">👆</span><span class="tap-label"></span>';
      document.body.appendChild(HINT.el);
    }
    const t = (!HINT.off && !P.on && (typeof V === 'undefined' || V.mode !== '360') && !document.querySelector('.modal-back, .phone-big')) ? hintTarget() : null;
    if (!t) { HINT.el.classList.remove('show'); return; }
    const r = t.el.getBoundingClientRect();
    HINT.el.style.left = Math.round(r.left + r.width / 2) + 'px';
    HINT.el.style.top = Math.round(r.top + r.height * 0.55) + 'px';
    HINT.el.querySelector('.tap-label').textContent = t.text;
    HINT.el.classList.add('show');
  }
  setInterval(placeHint, 350);
  addEventListener('scroll', placeHint, true);
  addEventListener('resize', placeHint);
  UI.act({ hintToggle() { HINT.off = !HINT.off; try { localStorage.setItem('zad_hints', HINT.off ? 'off' : 'on'); } catch (e) { /* ignore */ } placeHint(); APP.rerender(); } });
})();
