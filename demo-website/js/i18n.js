/* Phone apps in Arabic or English — chosen in Settings, remembered on this device.
 * The pages are written in English; in Arabic mode every visible text is swapped
 * after each render (exact phrases first, then patterns with numbers). */
(function () {
  'use strict';
  const KEY = 'zad_phone_lang';
  const get = () => { try { return localStorage.getItem(KEY) === 'ar' ? 'ar' : 'en'; } catch (e) { return 'en'; } };
  const set = (l) => { try { localStorage.setItem(KEY, l === 'ar' ? 'ar' : 'en'); } catch (e) { /* ignore */ } };

  const D = {
    // navigation & shell
    'My Zad': 'زاد حقي', 'Order': 'اطلب', 'Rewards': 'المكافآت', 'Stations': 'المحطات', 'Profile': 'حسابي', 'Settings': 'الإعدادات',
    'Machines': 'المكاين', 'Sales': 'المبيعات', 'Advertise': 'أعلن', 'Business': 'أعمال', 'Partner': 'شريك',
    // welcome / sign in
    'Welcome to Zad': 'هلا فيك في زاد', 'Sign in to collect stamps at every machine — or order as a guest.': 'سجّل دخولك عشان تجمع أختام من كل مكينة — أو اطلب كزائر.',
    'Order as a guest': 'اطلب كزائر', 'Sign in': 'تسجيل الدخول', 'Sign out': 'تسجيل الخروج', 'Sign in or create an account': 'سجّل دخول أو سوّ حساب',
    "You're browsing as a guest": 'إنت تتصفح كزائر', 'Sign in to see your orders, refunds and active containers.': 'سجّل دخولك عشان تشوف طلباتك واستردادك وعبواتك.',
    'Accounts are optional — you can order and get deposits back as a guest. An account keeps your loyalty stamps in sync across the website, app and machines.': 'الحساب اختياري — تقدر تطلب وتسترد التأمين كزائر. الحساب يحفظ أختامك في الموقع والتطبيق والمكاين.',
    'Prototype: no passwords. Pick a demo account or create one with just a name.': 'نموذج تجريبي: بدون كلمات سر. اختر حساب تجريبي أو سوّ حساب باسمك بس.',
    'Create an account': 'سوّ حساب', 'Name': 'الاسم', 'Email (optional)': 'الإيميل (اختياري)', 'Create account': 'سوّ الحساب', 'Continue as guest': 'كمّل كزائر',
    'Your name': 'اسمك', 'name@example.com': 'name@example.com',
    // wallet
    'View My History': 'شوف سجلي', 'Your Zad pass': 'بطاقة زاد حقتك', 'Scan at any machine to collect stamps.': 'امسحها عند أي مكينة عشان تجمع أختام.',
    'Scan at Machine 1': 'امسح عند المكينة', 'No active orders.': 'ما عندك طلبات الحين.', 'Order a meal': 'اطلب وجبة', 'Active orders': 'طلباتك الحالية', 'Your orders': 'طلباتك',
    'Ready': 'جاهز', 'Collected': 'تم الاستلام', 'Return': 'إرجاع',
    // trucks & menu
    'Food trucks': 'عربات الأكل', 'Every truck here serves in reusable Zad containers': 'كل العربات هنا تقدّم أكلها في عبوات زاد اللي ترجع', 'All': 'الكل',
    'Katara': 'كتارا', 'Qatar University': 'جامعة قطر', 'West Bay': 'الخليج الغربي', 'Aspire Park': 'حديقة أسباير', 'Education City': 'المدينة التعليمية',
    'Reusable ✓': 'عبوة ترجع ✓', 'All trucks': 'كل العربات', 'Reusable packaging': 'تغليف يرجع', 'Add': 'أضف', 'Sold out': 'نفد', 'Add more': 'أضف أكثر',
    'Smash burgers & fries': 'برجر سماش وبطاطس', 'Wood-fired pizza': 'بيتزا على الحطب', 'Fresh pasta bowls': 'باستا طازجة', 'Shawarma & wraps': 'شاورما ولفائف',
    'Machboos, biryani & rice plates': 'مجبوس وبرياني وأطباق رز', 'Grills, sandwiches & salads': 'مشاوي وسندويشات وسلطات', 'Fish, shrimp & seafood': 'سمك وروبيان ومأكولات بحرية',
    'Salads & healthy bowls': 'سلطات وأطباق صحية', 'All-day breakfast': 'فطور طول اليوم', 'Cakes, tiramisu & Arabic sweets': 'كيك وتيراميسو وحلويات عربية',
    'Fresh fruit cups & juices': 'فواكه وعصائر طازجة', 'Karak, coffee & cold drinks': 'كرك وقهوة ومشروبات باردة',
    'Burgers': 'برجر', 'Pizza': 'بيتزا', 'Pasta': 'باستا', 'Shawarma': 'شاورما', 'Rice': 'رز', 'Grills': 'مشاوي', 'Seafood': 'مأكولات بحرية', 'Salads': 'سلطات',
    'Breakfast': 'فطور', 'Sweets': 'حلويات', 'Fruit': 'فواكه', 'Drinks': 'مشروبات', 'Mains': 'أطباق رئيسية',
    // cart / checkout
    'Checkout': 'الدفع', 'Packaging': 'التغليف', 'Reusable Zad container': 'عبوة زاد اللي ترجع', 'Payment method': 'طريقة الدفع', 'Simulated': 'تجريبي',
    'Card': 'بطاقة', 'Apple Pay': 'Apple Pay', 'Google Pay': 'Google Pay',
    'No real card is charged. The prototype uses a simulated payment gateway; refunds go back to the same method.': 'ما ينخصم شي من بطاقة حقيقية. النموذج يستخدم دفع تجريبي، والاسترداد يرجع لنفس الطريقة.',
    'Order summary': 'ملخص الطلب', 'Meals': 'الوجبات', 'Refundable on return': 'يرجع لك لما ترجّع العبوة', 'Discounts': 'الخصومات', 'None available': 'ما في',
    'Total to pay': 'المجموع', 'You have': 'عندك', 'stamps. Return this container to earn one more.': 'أختام. رجّع هالعبوة وتاخذ ختم زيادة.', 'Clear cart': 'فضّي السلة',
    'Your cart is empty': 'السلة فاضية', 'Pick a food truck to get started.': 'اختر عربة أكل وابدأ.', 'Browse food trucks': 'تصفح عربات الأكل',
    // order page
    'All returned.': 'كلها رجعت.', 'Show at Machine 1 or the truck': 'ورّه للمكينة أو للعربة', "Single-use code · can't be redeemed twice": 'كود لمرة وحدة · ما ينستخدم مرتين',
    'Containers dispensed': 'طلعت العبوات', 'Machine 1 releases clean containers to the truck': 'المكينة تطلّع عبوات نظيفة', 'Accepted by the truck': 'العربة قبلت الطلب',
    'Preparing': 'نجهّزه', 'Ready for collection': 'جاهز للاستلام', 'Container returned': 'رجعت العبوة', 'Refund issued at a return station': 'تم الاسترداد في محطة الإرجاع',
    'Receipt': 'الفاتورة', 'Deposit refund': 'استرداد التأمين', 'Your containers': 'عبواتك', 'How to return:': 'كيف ترجّعها:',
    'finish your meal, then scan the QR on the lid at any Zad return station and drop the container in the slot. Your QAR 5 deposit is refunded instantly.': 'خلّص وجبتك، بعدين امسح الباركود عند أي محطة زاد وحط العبوة في الفتحة. ترجع لك ٤ ر.ق على طول.',
    'Find a station': 'دوّر محطة', 'Machine 1 kiosk': 'شاشة المكينة', 'COMPLETED': 'مكتمل', 'PENDING': 'قيد الانتظار', 'ACCEPTED': 'مقبول', 'PREPARING': 'نجهّزه', 'READY': 'جاهز', 'CANCELLED': 'ملغي',
    // rewards
    'Zad Rewards': 'مكافآت زاد', 'My Rewards': 'مكافآتي', 'My rewards': 'مكافآتي', 'FREE': 'مجاني', 'Free': 'مجاني',
    'Sign in to keep a loyalty balance. Every completed purchase-and-return earns a stamp; after 5 stamps your next return refunds the full QAR 5.': 'سجّل دخولك عشان تجمع أختام. كل شراء وإرجاع يعطيك ختم، وبعد ٥ أختام الإرجاع اللي بعده يرجّع لك ٥ ر.ق كاملة.',
    'Guests still get the QAR 5 deposit back — an account is only needed for stamps.': 'الزوار بعد يرجع لهم ٥ ر.ق — الحساب بس للأختام.',
    'Sample account · Reuse more. Get rewarded.': 'حساب تجريبي · رجّع أكثر، تكسب أكثر.', 'Reuse more. Get rewarded.': 'رجّع أكثر، تكسب أكثر.',
    'After 5 completed cycles, your 6th return refunds the full QAR 5.': 'بعد ٥ مرات، الإرجاع السادس يرجّع لك ٥ ر.ق كاملة.',
    'Completed cycles': 'مرات مكتملة', 'Next refund': 'الاسترداد الجاي', 'Next refund:': 'الاسترداد الجاي:', 'Completed reuse cycles': 'مرات الاستخدام المكتملة', 'lifetime': 'من البداية',
    'Free packaging uses': 'مرات التغليف المجاني', 'rewards redeemed': 'مكافآت مستخدمة', 'Refunds received': 'المبالغ المستردة', 'deposits + rewards': 'تأمين + مكافآت',
    'Single-use avoided*': 'بلاستيك ما انستخدم*', 'Refund history': 'سجل الاسترداد', 'Date': 'التاريخ', 'Container': 'العبوة', 'Station': 'المحطة', 'Refund': 'الاسترداد',
    'How stamps work': 'كيف الأختام تشتغل', 'One stamp per completed purchase': 'ختم لكل شراء', 'and': 'و', 'return.': 'إرجاع مكتمل.',
    "Buying without returning doesn't earn a stamp.": 'الشراء بدون إرجاع ما يعطي ختم.', 'A container can only be refunded once — duplicate scans earn nothing.': 'العبوة تنسترد مرة وحدة بس — المسح المكرر ما يحتسب.',
    "Cancelled or refunded orders don't count.": 'الطلبات الملغية أو المستردة ما تنحسب.', 'The reward is applied automatically on your 6th return, then the card resets.': 'المكافأة تنطبق لحالها في الإرجاع السادس، وبعدها البطاقة تبدأ من جديد.',
    'Your progress is the same on the website, app and every Zad machine.': 'تقدّمك نفسه في الموقع والتطبيق وكل مكاين زاد.',
    '*Environmental figures are estimates (28 g per disposable container), not verified results.': '*الأرقام البيئية تقديرية (٢٨ غرام لكل عبوة بلاستيك)، مو نتائج مؤكدة.',
    // stations
    'Zad stations': 'محطات زاد', 'Return containers at any return station · dispensers serve the food trucks next to them': 'رجّع العبوات في أي محطة إرجاع · مكاين الصرف تخدم العربات اللي جنبها',
    'Return station': 'محطة إرجاع', 'Dispenser': 'مكينة صرف', 'Maintenance': 'صيانة', 'Your demo location': 'موقعك التجريبي', 'Open': 'مفتوحة', 'Directions ↗': 'الاتجاهات ↗',
    'Schematic map · distances are approximate from a fixed demo location (no location access is used).': 'خريطة توضيحية · المسافات تقريبية من موقع تجريبي ثابت (ما نستخدم موقعك).',
    'Drying unit temperature check': 'فحص حرارة وحدة التجفيف', 'How to return': 'كيف ترجّع العبوة', 'Finish your meal (no need to wash it).': 'خلّص وجبتك (ما يحتاج تغسلها).',
    'Scan the QR on the lid at the station.': 'امسح الباركود عند المحطة.', 'Drop the container in the slot when it opens.': 'حط العبوة في الفتحة لما تنفتح.', 'Get your refund and stamp instantly.': 'ياك الاسترداد والختم على طول.',
    // profile
    'Loyalty': 'الأختام', 'View stamps': 'شوف الأختام', 'Orders': 'الطلبات', 'Active containers': 'العبوات اللي معك', 'No containers out right now.': 'ما معك عبوات الحين.',
    'Notifications': 'الإشعارات', 'Return reminders': 'تذكير بالإرجاع', 'Nudge me if a container is still with me after 24 h': 'ذكّرني إذا العبوة للحين معي بعد ٢٤ ساعة',
    'Reward updates': 'تحديثات المكافآت', 'Tell me when a free packaging use is ready': 'قل لي لما يصير عندي تغليف مجاني', 'Partner offers': 'عروض الشركاء',
    'Discounts from participating trucks': 'خصومات من العربات المشاركة', 'Order history': 'سجل الطلبات', 'Truck': 'العربة', 'Status': 'الحالة', 'Paid': 'المدفوع', 'Refunded': 'المسترد',
    'Profile & history': 'الحساب والسجل', 'No email': 'بدون إيميل',
    // partner app
    'sold today': 'انباع اليوم', 'food sales today': 'مبيعات اليوم', 'running low': 'قرّب يخلص', 'Refill all': 'عبّي الكل', 'sold out': 'نفد',
    'Stock goes down live with every order at the machine.': 'المخزون ينقص مباشرة مع كل طلب من المكينة.', 'Your food is not in any machine yet.': 'أكلك مو موجود في أي مكينة للحين.',
    'Last 7 days': 'آخر ٧ أيام', 'Top dishes': 'الأكثر مبيعًا', 'Latest orders': 'آخر الطلبات', 'No sales yet.': 'ما في مبيعات للحين.',
    'Book the station ad screen': 'احجز شاشة الإعلانات في المحطة', 'Any café, shop or truck can advertise on the screen above the Zad touchscreen.': 'أي مقهى أو محل أو عربة يقدر يعلن على الشاشة اللي فوق شاشة زاد.',
    '1 day': 'يوم', '1 week': 'أسبوع', '1 month': 'شهر', 'Business name': 'اسم المحل', 'Ad message': 'نص الإعلان', 'Contact number': 'رقم التواصل', 'Continue': 'كمّل',
    'e.g. 20% off today only': 'مثلًا: خصم ٢٠٪ اليوم بس', 'Check & pay': 'راجع وادفع', 'Edit': 'عدّل', 'Contact': 'التواصل', 'Your ad is live!': 'إعلانك شغّال!',
    'Book another': 'احجز إعلان ثاني', 'Your live ads': 'إعلاناتك الشغالة', 'Simulated payment': 'دفع تجريبي', 'Your business': 'محلك', 'Your message on the station screen': 'رسالتك على شاشة المحطة',
    'View cart': 'شوف السلة', 'An item in your cart is not on this menu': 'في صنف في سلتك مو من هالقائمة', 'Katara M1': 'كتارا M1', 'Katara M2': 'كتارا M2', 'QU M1': 'جامعة قطر M1',
    // settings
    '📱 Text an offer to Zad customers': '📱 أرسل عرض لزباين زاد برسالة', 'Send SMS offer': 'أرسل العرض SMS', 'Write the offer first': 'اكتب العرض أول',
    'Language': 'اللغة', 'Choose the language of the app.': 'اختر لغة التطبيق.', 'Business account': 'حساب المحل', 'Which partner is using this phone.': 'أي شريك يستخدم هالجوال.',
    'About': 'عن التطبيق', 'Zad prototype · payments, refunds and machines are simulated.': 'نموذج زاد التجريبي · الدفع والاسترداد والمكاين تجريبية.',
    // push notifications
    'Your meal is ready 🍽️': 'وجبتك جاهزة 🍽️', 'Your number was linked at a Zad station': 'انربط رقمك بمحطة زاد', 'Stamps will be added to your account': 'الأختام بتنضاف لحسابك',
    'Your 6th packaging use was free. Stamp card reset.': 'التغليف السادس كان مجاني. بطاقة الأختام بدأت من جديد.', 'Order cancelled': 'الطلب انلغى', 'Container dispensed': 'طلعت العبوة'
  };

  const P = [
    [/^Customers save stamps on their mobile number — no app\. Your offer reaches (\d+) numbers by SMS\.$/, (m) => `الزباين يجمعون أختامهم على رقم جوالهم — بدون تطبيق. عرضك يوصل لـ${m[1]} رقم برسالة SMS.`],
    [/^Offer sent to (\d+) customers by SMS$/, (m) => `انرسل العرض لـ${m[1]} زبون برسالة SMS`],
    [/^QAR ([\d.,]+)$/, (m) => `${m[1]} ر.ق`],
    [/^− QAR ([\d.,]+)$/, (m) => `− ${m[1]} ر.ق`],
    [/^from QAR ([\d.,]+)$/, (m) => `من ${m[1]} ر.ق`],
    [/^QAR ([\d.,]+) each$/, (m) => `${m[1]} ر.ق للواحد`],
    [/^Pay QAR ([\d.,]+)$/, (m) => `ادفع ${m[1]} ر.ق`],
    [/^Pay QAR ([\d.,]+)$/, (m) => `ادفع ${m[1]} ر.ق`],
    [/^(\d+)\/(\d+) stamps$/, (m) => `${m[1]}/${m[2]} أختام`],
    [/^(\d+) of (\d+) stamps$/, (m) => `${m[1]} من ${m[2]} أختام`],
    [/^(\d+) cycles$/, (m) => `${m[1]} مرات`],
    [/^(\d+) clean containers at (.+)$/, (m) => `${m[1]} عبوة نظيفة في ${tr(m[2])}`],
    [/^(\d+) clean now$/, (m) => `${m[1]} نظيفة الحين`],
    [/^Containers from (.+)$/, (m) => `العبوات من ${tr(m[1])}`],
    [/^(\d+) clean containers ready$/, (m) => `${m[1]} عبوة نظيفة جاهزة`],
    [/^Space for (\d+) more containers$/, (m) => `فيها مكان لـ ${m[1]} عبوة`],
    [/^Return & sanitisation station$/, () => 'محطة إرجاع وتعقيم'],
    [/^Container dispenser$/, () => 'مكينة صرف العبوات'],
    [/^≈ ([\d.]+) km$/, (m) => `≈ ${m[1]} كم`],
    [/^(\d+) more returns? to QAR 5 off your 6th meal$/, (m) => `باقي ${m[1]} إرجاع وتاخذ خصم ٥ ريال على السادسة`],
    [/^≈ (\d+) g of packaging$/, (m) => `≈ ${m[1]} غرام بلاستيك`],
    [/^Hello, (.+)$/, (m) => `هلا، ${tr(m[1])}`],
    [/^(.+) \(demo\)$/, (m) => `${m[1].replace('Sara', 'سارة').replace('Ahmed', 'أحمد')} (تجريبي)`],
    [/^(\d+) h ago$/, (m) => `قبل ${m[1]} ساعة`],
    [/^(\d+) min ago$/, (m) => `قبل ${m[1]} دقيقة`],
    [/^(\d+) d ago$/, (m) => `قبل ${m[1]} يوم`],
    [/^just now$/, () => 'الحين'],
    [/^(\d+) × (.+)$/, (m) => `${m[1]} × ${tr(m[2])}`],
    [/^Reusable packaging × (\d+)$/, (m) => `تغليف يرجع × ${m[1]}`],
    [/^(\d+) sold today$/, (m) => `${m[1]} انباع اليوم`],
    [/^(\d+) sold out$/, (m) => `${m[1]} نفد`],
    [/^(\d+) dish(?:es)? (?:is|are) sold out — bring fresh food and refill\.$/, (m) => `${m[1]} صنف نفد — جيب أكل طازج وعبّي.`],
    [/^(\d+) dish(?:es)? (?:is|are) running low — bring fresh food and refill\.$/, (m) => `${m[1]} صنف قرّب يخلص — جيب أكل طازج وعبّي.`],
    [/^Sales$/, () => 'المبيعات'],
    [/^(\d+) d left$/, (m) => `باقي ${m[1]} يوم`],
    [/^Returned$/, () => 'رجعت'],
    [/^QAR (\d+) back$/, (m) => `يرجع ${m[1]} ر.ق`],
    [/^QAR (\d+) deposits held$/, (m) => `${m[1]} ر.ق تأمين`],
    [/^QAR (\d+) per container$/, (m) => `${m[1]} ر.ق لكل عبوة`],
    [/^QAR (\d+) back when you return it$/, (m) => `يرجع لك ${m[1]} ر.ق لما ترجّعها`],
    [/^Pay QAR ([\d.,]+)$/, (m) => `ادفع ${m[1]} ر.ق`],
    [/^Refilled \+(\d+)$/, (m) => `تمت التعبئة +${m[1]}`],
    [/^Machine refilled · \+(\d+) meals$/, (m) => `تعبّت المكينة · +${m[1]} وجبة`],
    [/^Already full$/, () => 'مليانة'],
    [/^member since (.+)$/, (m) => `عضو من ${m[1]}`],
    [/^ordered (.+)$/, (m) => `انطلب ${m[1]}`],
    [/^(.+) is waiting in the Zad station tray — take it now$/, (m) => `${m[1]} ينتظرك في درج محطة زاد — خذه الحين`],
    [/^(.+) running low$/, (m) => `${tr(m[1])} قرّب يخلص`],
    [/^(.+) sold out$/, (m) => `${tr(m[1])} نفد`],
    [/^Only (\d+) left in (.+)\.$/, (m) => `باقي ${m[1]} بس في ${tr(m[2])}.`],
    [/^(.+) is empty — bring fresh food to refill\.$/, (m) => `${tr(m[1])} فاضية — جيب أكل طازج وعبّي.`],
    [/^Order (ZAD-\d+) confirmed$/, (m) => `تم تأكيد الطلب ${m[1]}`],
    [/^(\d+) container\(s\)$/, (m) => `${m[1]} عبوة`],
    [/^(\d+) items?$/, (m) => `${m[1]} ${m[1] === '1' ? 'صنف' : 'أصناف'}`],
    [/^QAR ([\d.,]+) \+ packaging$/, (m) => `${m[1]} ر.ق + التغليف`],
    [/^(.+) ·$/, (m) => `${tr(m[1])} ·`],
    [/^· (.+)$/, (m) => `· ${tr(m[1])}`],
    [/^🟢 online$/, () => '🟢 شغّالة'],
    [/^(.+) \(simulated\)$/, (m) => `${tr(m[1])} (تجريبي)`],
    [/^(.+) M2$/, (m) => `${tr(m[1])} M2`],
    [/^Returned · QAR (\d+) back$/, (m) => `رجعت · يرجع ${m[1]} ر.ق`]
  ];

  function tr(s) {
    if (!s) return s;
    if (D[s]) return D[s];
    const names = window.KIOSK && window.KIOSK.AR_NAMES;
    if (names && names[s]) return names[s];
    for (const [re, fn] of P) { const m = s.match(re); if (m) return fn(m); }
    // "A · B · C": translate each part
    if (s.includes(' · ')) { const parts = s.split(' · '); const out = parts.map(tr); if (out.some((x, i) => x !== parts[i])) return out.join(' · '); }
    // a leading emoji, then text
    const e = s.match(/^(\p{Extended_Pictographic}\S*)\s+(.+)$/u);
    if (e) { const r = tr(e[2]); if (r !== e[2]) return `${e[1]} ${r}`; }
    return s;
  }

  function translate(root) {
    if (get() !== 'ar' || !root) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let n;
    while ((n = tw.nextNode())) nodes.push(n);
    nodes.forEach((node) => {
      const p = node.parentElement;
      if (!p || p.closest('script,style,svg,.mono,.steel-tag')) return;
      const raw = node.nodeValue;
      const t = raw.replace(/\s+/g, ' ').trim();
      if (!t || !/[A-Za-z]/.test(t)) return;
      const r = tr(t);
      if (r !== t) node.nodeValue = raw.replace(raw.trim(), r);
    });
    root.querySelectorAll('[placeholder]').forEach((el) => { const r = tr(el.placeholder); if (r !== el.placeholder) el.placeholder = r; });
  }

  function applyDir() {
    const ar = get() === 'ar';
    document.documentElement.lang = ar ? 'ar' : 'en';
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    document.body.classList.toggle('rtl', ar);
  }

  window.PHONE_I18N = { get, set, tr, translate, applyDir };
})();
