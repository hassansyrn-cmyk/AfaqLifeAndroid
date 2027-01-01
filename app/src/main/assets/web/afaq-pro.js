/* ============================================================
   آفاق برو — الاشتراك، شاشة البرو، بلا حدود، النسخ السحابي المشفّر
   يُحمَّل بعد afaq-v2.js. لا يغيّر أي مفتاح بيانات موجود (afaq3_).
   حالة البرو تأتي من Google Play عبر AfaqAndroid؛ المحفوظ هنا للعرض فقط.
   ============================================================ */
(function(){
'use strict';

const AR = () => currentLang() === 'ar';
const L = (ar, en) => AR() ? ar : en;
const esc = s => escapeHtml(s);
const bridge = () => window.AfaqAndroid || null;
const has = fn => { const b = bridge(); return !!(b && typeof b[fn] === 'function'); };
const toast = m => showToast(m);
const haptic = k => { if(typeof window.afaqHaptic === 'function') window.afaqHaptic(k); };

const FREE_HABITS = 5;
const PK = { CACHE: P + 'pro_cache' };
const DAY = 86400000;

/* ---------- state ---------- */
function parse(s, fb){ try{ return JSON.parse(s); }catch(e){ return fb; } }
function readState(){
  if(has('getProState')){
    const s = parse(bridge().getProState(), null);
    if(s){ setData(PK.CACHE, { active: !!s.active, at: Date.now() }); return s; }
  }
  return { active: false, debugBuild: false };
}
function readPrices(){ return has('getProPrices') ? parse(bridge().getProPrices(), { ready: false }) : { ready: false }; }
let state = readState();
let prices = readPrices();
const isPro = () => !!state.active;
window.afaqIsPro = isPro;
window.AFAQ_PRO = { freeHabits: FREE_HABITS, isPro };

/* ---------- pure helpers (tested) ---------- */
function canAddHabit(selectedCount, pro){ return !!pro || selectedCount < FREE_HABITS; }
function trialDays(period){
  if(!period) return 0;
  const m = /^P(?:(\d+)W)?(?:(\d+)D)?$/.exec(period); if(!m) return 0;
  return (Number(m[1] || 0) * 7) + Number(m[2] || 0);
}
function needsAutoBackup(status, pro, now){ return !!pro && !!status && !!status.linked && (now - (status.last || 0)) > 20 * 3600000; }
function collectBackup(){
  const data = {}; Object.keys(localStorage).filter(k => k.startsWith(P)).forEach(k => data[k] = localStorage.getItem(k));
  return JSON.stringify({ app: 'afaq-life', format: 1, version: '2.1', created: new Date().toISOString(), data });
}
window.AFAQ_PRO.test = { canAddHabit, trialDays, needsAutoBackup, collectBackup };

/* ---------- paywall ---------- */
let plan = 'yearly';
let paywallOpen = false;
function priceText(p){
  const live = prices && prices.ready && prices[p] && prices[p].price;
  if(live) return esc(prices[p].price);
  return '—';
}
function trialFor(p){
  if(prices && prices.ready){ return prices[p] ? trialDays(prices[p].trialPeriod) : 0; }
  return 0;
}
function fineText(){
  if(!prices?.ready || !prices[plan]?.price)return L('تعذّر عرض السعر. تحقّق من اتصال Google Play قبل الاشتراك.', 'Price unavailable. Check your Google Play connection.');
  const price = `<bdi>${priceText(plan)}</bdi>`, per = plan === 'monthly' ? L('كل شهر', 'a month') : L('كل سنة', 'a year');
  return L(`يتجدد الاشتراك تلقائيًا بسعر ${price} ${per} حتى تلغيه من Google Play، وفيها يظهر السعر النهائي.`, `Renews automatically at ${price} ${per} until you cancel in Google Play, which shows the final price.`);
}
const FEATURES = () => [
  ['shifts', 'work', L('خطة تتبع مناوباتك', 'A plan that follows your shifts'), L('ارسم نمط دوامك مرة واحدة، ويعرف آفاق كل يوم قادم: صباحي أو ليلي أو راحة.', 'Draw your pattern once and Afaq knows every day ahead: day, night or off.')],
  ['insights', 'trending', L('قراءة كاملة لأيامك', 'A full reading of your days'), L('أقوى وقت ويوم لكل عادة، وما يرتبط بإنجازك من طاقة ومزاج ودوام.', 'Each habit’s best time and day, and what goes with a good day.')],
  ['trial', 'beaker', L('تجارب بلا حدّ', 'Unlimited trials'), L('غيّر وقت عادة أو حجمها سبعة أيام، وشاهد الفرق بالأرقام.', 'Change a habit’s time or size for seven days and see the difference.')],
  ['habits', 'check-circle', L('عادات وأهداف بلا حدّ', 'Unlimited habits and amounts'), L('أكثر من خمس عادات، وعدّاد للصفحات والدقائق والأكواب.', 'More than five habits, with counters for pages, minutes and cups.')],
  ['rescue', 'shield', L('أيام مخفّفة متى احتجت', 'Light days whenever you need'), L('السفر والتعب لا يقطعان سلسلتك، ولكل نوع يوم هدفه.', 'Travel and tiredness don’t break your streak; each day type has its target.')],
  ['year', 'calendar', L('سنتك في سماء واحدة', 'Your year in one sky'), L('اثنان وخمسون أسبوعًا، وحصاد كامل لكل أسبوع.', 'Fifty-two weeks, and the full harvest every week.')],
  ['cloud', 'cloud', L('نسخة سحابية مشفّرة', 'Encrypted cloud backup'), L('كل يوم تلقائيًا، في المكان الذي تختاره أنت.', 'Daily and automatic, in a place you choose.')],
  ['challenge', 'flag', L('كل البرامج', 'Every program'), L('نوم ومشي وقراءة وامتنان، خطوة كل يوم لثلاثة أسابيع أو شهر.', 'Sleep, walking, reading and gratitude, one step a day.')]
];
const HEADS = () => ({
  habits: [L('خمس عادات بداية جميلة', 'Five habits is a fine start'), L('أكمل بلا حدّ، بخطة تتّسع لكل ما تبنيه.', 'Keep going without a limit, in a plan that fits it all.')],
  rescue: [L('الأيام الصعبة لا تقطع سلسلتك', 'Hard days don’t break your streak'), L('خفّف أي يوم متى احتجت، وعُد غدًا من حيث توقفت.', 'Lighten any day you need, and pick up tomorrow where you left off.')],
  shifts: [L('يومك يتبع مناوبتك', 'Your day follows your shift'), L('ليلي أو صباحي أو راحة: خطواتك تنتقل وحدها إلى وقتك الفارغ.', 'Night, day or off: your steps move to your free time by themselves.')],
  modes: [L('لكل يوم خطته', 'Every kind of day has its plan'), L('دوام وسفر وامتحان وتعب، ولكل منها هدف يناسبه.', 'Work, travel, exams and tired days, each with a fitting target.')],
  prayer: [L('كل عاداتك حول صلاتك', 'All your habits around your prayers'), L('تنتقل المواعيد مع الصلاة طوال السنة دون أن تعدّلها.', 'Times move with the prayers all year, with nothing to edit.')],
  insights: [L('أيامك تقول أكثر من هذا', 'Your days say more than this'), L('اعرف متى تنجز، وما الذي يسبق أفضل أيامك.', 'Learn when you do your best, and what comes before your best days.')],
  year: [L('سنة كاملة في سماء واحدة', 'A whole year in one sky'), L('كل يوم أضأته، أمامك في نظرة واحدة.', 'Every day you lit, at a glance.')],
  trial: [L('جرّب، وقِس، وأبقِ ما ينفعك', 'Try, measure, keep what works'), L('أكثر من تجربة كل شهر، بنتيجة من أرقامك أنت.', 'More than one trial a month, with results from your own numbers.')],
  report: [L('بقية قصة أسبوعك', 'The rest of your week’s story'), L('أقوى أيامك، وأفضل أوقاتك، وخطوة للأسبوع القادم.', 'Your strongest days, best times and a step for next week.')],
  goal: [L('أهداف تُعدّ وتُقاس', 'Goals you can count'), L('صفحات ودقائق وأكواب، بدل نعم أو لا.', 'Pages, minutes and cups, instead of yes or no.')],
  stats: [L('عادتك تحت الضوء', 'Your habit in full light'), L('قوتها، وأقوى أيامها، وكيف ترتبط بغيرها.', 'Its strength, best days and links to your other habits.')],
  challenge: [L('ثلاثة أسابيع تكفي لتبدأ', 'Three weeks is enough to begin'), L('خطوة واحدة كل يوم، مكتوبة لك من أولها إلى آخرها.', 'One step a day, written for you from start to finish.')],
  themes: [L('ألوان تشبهك', 'Colours that suit you'), L('ستة ألوان للتطبيق، ومعها كل ما في برو.', 'Six app colours, along with everything in Pro.')],
  cloud: [L('يضيع الهاتف، ولا تضيع أيامك', 'Lose the phone, keep your days'), L('نسخة يومية مشفّرة بعبارة لا يعرفها أحد غيرك.', 'A daily backup, encrypted with a phrase only you know.')]
});
function saving(){ const y = prices?.ready && prices.yearly, m = prices?.ready && prices.monthly; if(!(y?.micros > 0) || !(m?.micros > 0) || y.currency !== m.currency) return 0; return Math.round((1 - y.micros / (m.micros * 12)) * 100); }
function monthlyEquivalent(){
  const y=prices?.ready&&prices.yearly;
  if(!y?.currency||!(y.micros>0))return '';
  try{
    const money=new Intl.NumberFormat(currentLang()==='ar'?'ar-AE-u-nu-latn':'en',{style:'currency',currency:y.currency}).format(y.micros/12000000);
    return L('نحو ','About ')+'<bdi>'+esc(money)+'</bdi>'+L(' شهريًا',' a month');
  }catch{return '';}
}
function planBtn(p){
  const on = plan === p, yearly = p === 'yearly', save = yearly ? saving() : 0;
  return `<button type="button" class="pw-plan${on ? ' on' : ''}" aria-pressed="${on}" onclick="afaqProPick('${p}')"><i aria-hidden="true"></i>
    <span class="pw-plan-txt"><b>${yearly ? L('سنوي', 'Yearly') : L('شهري', 'Monthly')}${save >= 5 ? ` <em>${L('وفّر', 'Save')} ${save}%</em>` : ''}</b><small>${yearly ? monthlyEquivalent() || L('دفعة واحدة كل عام', 'Billed once a year') : L('ألغِ متى شئت', 'Cancel anytime')}</small></span>
    <b class="pw-plan-price"><bdi>${priceText(p)}</bdi></b></button>`;
}
/* what happens and when, in the order it happens */
function trialLine(){
  const d = trialFor(plan); if(!d || !prices?.[plan]?.price) return '';
  return `<ol class="pw-trial"><li><b>${L('اليوم', 'Today')}</b><span>${L('يُفتح كل شيء مجانًا', 'Everything opens, free')}</span></li><li><b>${L('خلال', 'Within')} ${d} ${L(d <= 10 ? 'أيام' : 'يومًا', 'days')}</b><span>${L('ألغِ من Google Play ولا يُخصم شيء', 'Cancel in Google Play and pay nothing')}</span></li><li><b>${L('بعدها', 'After that')}</b><span><bdi>${priceText(plan)}</bdi> ${plan === 'monthly' ? L('كل شهر', 'a month') : L('كل سنة', 'a year')}</span></li></ol>`;
}
const ctaText = () => { const d = trialFor(plan); return d ? L(`ابدأ ${d} ${d <= 10 ? 'أيام' : 'يومًا'} مجانًا`, `Start ${d} free days`) : L('اشترك في برو', 'Get Pro'); };
function loggedDays(){ const s = new Set(); Object.values(getData(K.HABIT_PROG, {}) || {}).forEach(h => Object.entries((h && h.days) || {}).forEach(([k, v]) => { if(v) s.add(k); })); return s.size; }
function paywallHtml(source){
  const SI = window.skyIcon, head = HEADS()[source] || [L('يومك يتغيّر، وخطتك تتغيّر معه', 'Your day changes, and your plan changes with it'), L('كل ما في آفاق، بعمق أكبر ودون إعلانات.', 'Everything in Afaq, deeper and without ads.')];
  const lead = { modes: 'shifts', prayer: 'shifts', report: 'year', goal: 'habits', stats: 'insights', themes: 'insights' }[source] || source;
  const list = FEATURES().sort((a, b) => (b[0] === lead) - (a[0] === lead)), n = loggedDays();
  return `<div class="pw">
    <header class="pw-hero" id="pwHero"><div class="pw-top"><button type="button" class="pw-x" aria-label="${L('إغلاق', 'Close')}" onclick="afaqCloseTopSheet()">${SI('close')}</button><button type="button" class="pw-link" onclick="afaqProRestore()">${L('استعادة المشتريات', 'Restore purchases')}</button></div>
      <small>${L('آفاق برو', 'Afaq Pro')}</small><h2>${head[0]}</h2><p>${head[1]}</p>${window.SKY.dunes()}</header>
    <div class="pw-in">
      ${n >= 14 ? `<p class="pw-you">${L(`سجّلت ${n} ${n % 100 >= 3 && n % 100 <= 10 ? 'أيام' : 'يومًا'} في آفاق. مع برو ترى كل ما تقوله هذه الأيام.`, `You have logged ${n} days in Afaq. With Pro you see everything they say.`)}</p>` : ''}
      <ul class="pw-feats">${list.slice(0, 6).map(f => `<li>${SI(f[1])}<span><b>${f[2]}</b><small>${f[3]}</small></span></li>`).join('')}<li>${SI('sparkle')}<span><b>${L('بلا إعلانات، مع كل الألوان والبرامج', 'No ads, with every colour and program')}</b></span></li></ul>
      <div id="pwTrial">${trialLine()}</div>
      <p class="pw-free"><b>${L('يبقى مجانيًا دائمًا:', 'Always free:')}</b> ${L('خمس عادات، وخطة يومك، ومواقيت الصلاة، وافتتاح اليوم وختامه، وخطة رمضان، والمكتبة كاملة.', 'five habits, your day plan, prayer times, opening and closing the day, the Ramadan plan and the whole library.')}</p>
    </div>
    <div class="pw-foot"><div class="pw-plans" id="pwPlans">${planBtn('yearly')}${planBtn('monthly')}</div>
      <button type="button" class="btn btn-primary pw-cta" id="pwCta" onclick="afaqProBuy()">${ctaText()}</button>
      <p class="pw-fine" id="pwFine">${fineText()}</p></div></div>`;
}
function openPaywall(source){
  if(isPro()){ toast(L('برو مفعّل لديك ✓', 'Pro is already on ✓')); return; }
  prices = readPrices();
  if(paywallOpen)return;
  paywallOpen = true;
  const sh = afaqOpenSheet(paywallHtml(source), () => { paywallOpen = false; window.skyBarsBack(); });
  sh.classList.add('pw-sheet'); sh.dataset.source = source || '';
  window.skyBars(window.SKY.paintSky(sh.querySelector('#pwHero'), 1066, null).top);
  sh.setAttribute('role','dialog');sh.setAttribute('aria-label',L('خطط آفاق برو','Afaq Pro plans'));
  /* with large system text the plans would cover the page, so they move to its end */
  const foot=sh.querySelector('.pw-foot');foot.classList.toggle('flow',foot.offsetHeight>innerHeight*.45);
  sh.tabIndex=-1;sh.focus({preventScroll:true});
}
function rerenderPaywall(){
  const sh = document.querySelector('.v2-sheet.pw-sheet'); if(!sh) return;
  const plans = sh.querySelector('#pwPlans'); if(plans) plans.innerHTML = planBtn('yearly') + planBtn('monthly');
  const tl = sh.querySelector('#pwTrial'); if(tl) tl.innerHTML = trialLine();
  const fine = sh.querySelector('#pwFine'); if(fine) fine.innerHTML = fineText();
  const cta = sh.querySelector('#pwCta'); if(cta) cta.textContent = ctaText();
}
window.afaqOpenPaywall = openPaywall;
window.afaqProPick = function(p){ plan = p === 'monthly' ? 'monthly' : 'yearly'; haptic('tap'); rerenderPaywall(); };
window.afaqProBuy = function(){
  if(!has('buyPro')){ toast(L('الاشتراك متاح من تطبيق آفاق على أندرويد', 'Subscribe from the Afaq Android app')); return; }
  if(!prices?.ready || !prices[plan]?.price){ prices=readPrices(); rerenderPaywall();toast(L('تأكد من السعر ثم اضغط مجددًا','Check the price and tap again'));return; }
  haptic('tap'); bridge().buyPro(plan);
};
window.afaqProRestore = function(){
  if(!has('restorePro')){ toast(L('الاستعادة متاحة من تطبيق أندرويد', 'Restore from the Android app')); return; }
  toast(L('نتحقق من اشتراكك…', 'Checking your subscription...')); bridge().restorePro();
};
window.afaqProManage = function(){ if(has('manageProSubscription')) bridge().manageProSubscription(); };

/* ---------- events from Android ---------- */
window.afaqOnProPrices = function(p){ prices = p || { ready: false }; rerenderPaywall(); };
window.afaqOnProState = function(s){
  const was = isPro(); state = s || { active: false };
  setData(PK.CACHE, { active: isPro(), at: Date.now() });
  if(isPro() && !was && paywallOpen) afaqCloseTopSheet();
  refreshProUI();
  window.dispatchEvent(new Event("afaq:subscription"));
};
window.afaqOnProEvent = function(ev){
  const msg = {
    purchased: L('أهلًا بك في آفاق برو ✓', 'Welcome to Afaq Pro ✓'),
    restored: L('استُعيد اشتراكك ✓', 'Your subscription is back ✓'),
    nothing_to_restore: L('لم نجد اشتراكًا على حساب Google هذا', 'No subscription found on this Google account'),
    pending: L('الدفع قيد المعالجة، وسيُفعَّل برو فور اكتماله.', 'Payment is processing. Pro opens once it completes.'),
    unavailable: L('الاشتراك غير جاهز بعد في Google Play. حاول لاحقًا.', 'Subscriptions are not ready in Google Play yet. Try later.'),
    error: L('حدث خطأ في الدفع، ولم يُخصم شيء.', 'Payment failed, and nothing was charged.'),
    restoring: L('جارٍ الاتصال بـ Google Play، حاول بعد لحظات.', 'Connecting to Google Play, try again in a moment.')
  }[ev];
  if(msg) toast(msg);
  if(ev === 'purchased' || ev === 'restored') haptic('success');
};

/* ---------- unlimited habits ---------- */
window.toggleSelectHabitRow = function(id){
  let selected = getData(K.HABITS_SEL, ['water', 'reading']);
  if(selected.includes(id)){
    if(selected.length === 1) return;
    selected = selected.filter(x => x !== id);
  } else {
    if(!canAddHabit(selected.length, isPro())){ haptic('heavy'); openPaywall('habits'); return; }
    selected.push(id);
  }
  setData(K.HABITS_SEL, selected);
  renderHabitScreen();
};
function habitHint(){
  const wrap = document.getElementById('habitPickWrap'); if(!wrap) return;
  let el = document.getElementById('proHabitHint');
  if(!el){ el = document.createElement('div'); el.id = 'proHabitHint'; el.className = 'pro-hint'; wrap.before(el); }
  const n = getData(K.HABITS_SEL, ['water', 'reading']).length;
  el.innerHTML = isPro() ? `<span>${L(`${n} عادات مختارة`, `${n} habits picked`)}</span><b class="pro-badge">${L('برو · بلا حدود', 'Pro · unlimited')}</b>`
    : `<span>${L(`${Math.min(n, FREE_HABITS)} من ${FREE_HABITS} عادات`, `${Math.min(n, FREE_HABITS)} of ${FREE_HABITS} habits`)}</span><button type="button" class="pro-link" onclick="afaqOpenPaywall('habits')">${L('بلا حدود مع برو', 'Unlimited with Pro')}</button>`;
}
const _renderHabit = window.renderHabitScreen;
window.renderHabitScreen = renderHabitScreen = function(){ _renderHabit(); habitHint(); };

/* ---------- settings: Pro card + cloud backup card ---------- */
function cloudStatus(){ return has('cloudBackupStatus') ? parse(bridge().cloudBackupStatus(), { linked: false }) : { linked: false }; }
function when(ms){
  if(!ms) return L('لا توجد نسخة بعد', 'No backup yet');
  const d = new Date(ms);
  return d.toLocaleString(AR() ? 'ar-EG-u-nu-latn' : 'en-US', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}
function proCardHtml(){
  const dbg = state.debugBuild ? `<div class="settings-row pro-debug"><p style="margin:0">${L('محاكاة البرو (نسخة الاختبار فقط)', 'Simulate Pro (test build only)')}</p>
      <label class="switch"><input type="checkbox" ${state.debug ? 'checked' : ''} onchange="afaqProDebug(this.checked)"><span class="track"></span><span class="thumb"></span></label></div>` : '';
  if(isPro()){
    const planTxt = state.plan === 'monthly' ? L('شهري', 'Monthly') : state.plan === 'yearly' ? L('سنوي', 'Yearly') : '';
    const sub = state.debug && !state.purchased ? L('محاكاة للاختبار، دون اشتراك حقيقي.', 'Simulated for testing, no real subscription.')
      : (state.autoRenewing ? L('يتجدد تلقائيًا من Google Play.', 'Renews automatically through Google Play.') : L('أُلغي، ويبقى فعّالًا حتى نهاية الفترة المدفوعة.', 'Cancelled, stays on until the paid period ends.'));
    return `<div class="pro-card-head"><h3>${L('آفاق برو', 'Afaq Pro')}</h3><b class="pro-badge">${L('مفعّل', 'Active')}${planTxt ? ' · ' + planTxt : ''}</b></div>
      <p class="muted">${sub}</p>
      <div class="btn-row"><button class="btn btn-outline" onclick="afaqProManage()">${L('إدارة الاشتراك', 'Manage subscription')}</button><button class="btn btn-outline" onclick="afaqProRestore()">${L('استعادة المشتريات', 'Restore purchases')}</button></div>${dbg}`;
  }
  return `<div class="pro-card-head"><h3>${L('آفاق برو', 'Afaq Pro')}</h3></div>
    <p class="muted">${L('بلا إعلانات، وعادات بلا حدود، ونسخ سحابي مشفّر.', 'No ads, unlimited habits, and encrypted cloud backup.')}</p>
    <div class="btn-row"><button class="btn btn-primary" onclick="afaqOpenPaywall('settings')">${trialFor(plan) ? L('جرّب 7 أيام مجانًا', 'Try 7 days free') : L('اشترك في برو', 'Get Pro')}</button><button class="btn btn-outline" onclick="afaqProRestore()">${L('استعادة المشتريات', 'Restore purchases')}</button></div>${dbg}`;
}
function cloudCardHtml(){
  const st = cloudStatus();
  const restoreBtn = `<button class="btn btn-outline" onclick="afaqCloudRestoreAsk()">${L('استرجاع من نسخة سحابية', 'Restore from cloud backup')}</button>`;
  const head = `<h3>${ic('cloud')} <span>${L('النسخ السحابي المشفّر', 'Encrypted cloud backup')}</span>${isPro() ? '' : ` <b class="pro-badge">${L('برو', 'Pro')}</b>`}</h3>`;
  if(st.linked){
    return `${head}<p class="muted">${L('آخر نسخة', 'Last backup')}: ${esc(when(st.last))}${st.last && !st.lastOk ? ' · ' + L('لم ينجح، وسنعيد المحاولة', 'failed, will retry') : ''}</p>
      <p class="muted">${L('يُنسخ تلقائيًا مرة يوميًا عند إغلاق التطبيق، مشفّرًا بعبارة السر.', 'Backs up once a day when you close the app. Encrypted with your passphrase.')}</p>
      <div class="btn-row">${isPro() ? `<button class="btn btn-primary" onclick="afaqCloudNow()">${L('انسخ الآن', 'Back up now')}</button>` : ''}<button class="btn btn-outline" onclick="afaqCloudUnlink()">${L('فك الربط', 'Unlink')}</button></div>
      <div class="btn-row">${restoreBtn}</div>`;
  }
  const main = isPro() ? `<button class="btn btn-primary" onclick="afaqCloudSetupAsk()">${L('فعّل النسخ السحابي', 'Turn on cloud backup')}</button>`
                       : `<button class="btn btn-primary" onclick="afaqOpenPaywall('cloud')">${L('افتح مع برو', 'Unlock with Pro')}</button>`;
  return `${head}<p class="muted">${L('اختر مكان النسخة مثل Google Drive، وسينسخ التطبيق تلقائيًا كل يوم. لا نستطيع نحن ولا Google قراءتها.', 'Pick a place like Google Drive and the app backs up daily on its own. Nobody, not us or Google, can read it.')}</p>
    <div class="btn-row">${main}</div><div class="btn-row">${restoreBtn}</div>`;
}
function enhanceProSettings(){
  const scr = document.getElementById('screen-settings'); if(!scr) return;
  let pc = document.getElementById('proCard');
  if(!pc){ pc = document.createElement('div'); pc.id = 'proCard'; pc.className = 'card pro-card'; const h = scr.querySelector('.hero-title'); if(h) h.after(pc); else scr.prepend(pc); }
  pc.classList.toggle('on', isPro()); pc.innerHTML = proCardHtml();
  let cc = document.getElementById('proCloudCard');
  if(!cc){
    cc = document.createElement('div'); cc.id = 'proCloudCard'; cc.className = 'card';
    const v2 = document.getElementById('v2BackupCard');
    const anchor = v2 || [...scr.querySelectorAll('.card')].find(c => c.querySelector('[onclick="clearAllData()"]'));
    if(v2) v2.after(cc); else if(anchor) anchor.before(cc); else scr.appendChild(cc);
  }
  cc.innerHTML = cloudCardHtml();
}
function refreshProUI(){
  if(document.getElementById('proCard')) enhanceProSettings();
  if(document.getElementById('habitPickWrap') && document.getElementById('proHabitHint')) habitHint();
}
window.afaqProDebug = function(on){ if(has('setDebugPro')) bridge().setDebugPro(!!on); };

/* ---------- cloud backup flows ---------- */
window.afaqCloudSetupAsk = function(){
  if(!isPro()){ openPaywall('cloud'); return; }
  window.__proCloudGo = function(){
    const a = (document.getElementById('pcPass1') || {}).value || '', b = (document.getElementById('pcPass2') || {}).value || '';
    const err = document.getElementById('pcErr');
    if(a.length < 6){ err.textContent = L('يجب أن تتكون العبارة من 6 أحرف على الأقل', 'Use at least 6 characters'); return; }
    if(a !== b){ err.textContent = L('العبارتان غير متطابقتين', 'The two entries don\'t match'); return; }
    afaqCloseTopSheet(); toast(L('اختر مكان حفظ النسخة، مثل Google Drive', 'Pick where to keep the backup, such as Google Drive'));
    bridge().cloudBackupSetup(a);
  };
  afaqOpenSheet(`<h3>${L('عبارة سر للنسخة', 'Backup passphrase')}</h3>
    <p class="sub">${L('نشفّر النسخة بهذه العبارة قبل أن تغادر جوالك. احفظها في مكان آمن، فإن نسيتها لن نستطيع استرجاع النسخة.', 'We encrypt the backup with this before it leaves your phone. Keep it safe: if you forget it, the backup can\'t be recovered.')}</p>
    <label class="pro-field"><span>${L('العبارة', 'Passphrase')}</span><input id="pcPass1" type="password" autocomplete="new-password" dir="auto"></label>
    <label class="pro-field"><span>${L('أعد كتابتها', 'Type it again')}</span><input id="pcPass2" type="password" autocomplete="new-password" dir="auto"></label>
    <p class="pro-err" id="pcErr" role="alert"></p>
    <div class="btn-row"><button class="btn btn-outline" onclick="afaqCloseTopSheet()">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" onclick="__proCloudGo()">${L('اختر مكان النسخة', 'Choose location')}</button></div>`);
};
window.afaqOnCloudLinked = function(ok){
  if(ok){ manualBackup = true; if(has('cloudBackupWrite')) bridge().cloudBackupWrite(collectBackup()); }
  else toast(L('لم يُربط النسخ السحابي', 'Cloud backup was not set up'));
  refreshProUI();
};
let manualBackup = false;
window.afaqCloudNow = function(){ if(!has('cloudBackupWrite')) return; manualBackup = true; toast(L('جارٍ النسخ…', 'Backing up...')); bridge().cloudBackupWrite(collectBackup()); };
window.afaqOnCloudBackup = function(ok){
  if(manualBackup) toast(ok ? L('حُفظت النسخة السحابية ✓', 'Cloud backup saved ✓') : L('لم تُحفظ النسخة. تأكد من الإنترنت أو من مكان الحفظ.', 'Backup failed. Check your connection or the save location.'));
  if(manualBackup && ok) haptic('success');
  manualBackup = false; refreshProUI();
};
window.afaqCloudUnlink = async function(){
  const ok = await afaqConfirm(L('فك ربط النسخ السحابي؟', 'Unlink cloud backup?'), L('سيتوقف النسخ التلقائي، ويبقى ملف النسخة في مكانه ويمكنك استرجاعه بعبارة السر.', 'Automatic backup stops. The backup file stays where it is, and you can restore it with your passphrase.'), L('فك الربط', 'Unlink'), true);
  if(!ok) return; if(has('cloudBackupUnlink')) bridge().cloudBackupUnlink(); refreshProUI();
};
window.afaqCloudRestoreAsk = function(){
  if(!has('cloudBackupRestore')){ toast(L('الاسترجاع متاح من تطبيق أندرويد', 'Restore from the Android app')); return; }
  window.__proRestoreGo = function(){
    const a = (document.getElementById('prPass') || {}).value || '';
    if(!a){ document.getElementById('prErr').textContent = L('اكتب عبارة السر', 'Enter your passphrase'); return; }
    afaqCloseTopSheet(); toast(L('اختر ملف النسخة (afaq-cloud-backup)', 'Pick the backup file (afaq-cloud-backup)'));
    bridge().cloudBackupRestore(a);
  };
  afaqOpenSheet(`<h3>${L('استرجاع نسخة سحابية', 'Restore cloud backup')}</h3>
    <p class="sub">${L('اكتب عبارة السر التي اخترتها، ثم اختر ملف النسخة.', 'Enter the passphrase you chose, then pick the backup file.')}</p>
    <label class="pro-field"><span>${L('عبارة السر', 'Passphrase')}</span><input id="prPass" type="password" autocomplete="current-password" dir="auto"></label>
    <p class="pro-err" id="prErr" role="alert"></p>
    <div class="btn-row"><button class="btn btn-outline" onclick="afaqCloseTopSheet()">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" onclick="__proRestoreGo()">${L('اختر الملف', 'Pick file')}</button></div>`);
};
window.afaqOnCloudRestore = function(text, reason){
  if(reason === 'ok' && text){ refreshProUI(); window.afaqOnBackupImported(text); return; }
  if(reason === 'wrong') toast(L('عبارة السر خاطئة، أو الملف ليس نسخة من آفاق', 'Wrong passphrase, or not an Afaq backup'));
  else if(reason === 'read') toast(L('تعذّرت قراءة الملف', 'Could not read the file'));
};

/* ---------- boot ---------- */
const _go = window.go;
window.go = go = function(name){ _go(name); if(name === 'settings') enhanceProSettings(); if(name === 'habit') habitHint(); };
const _goTab = window.goTab;
window.goTab = goTab = function(tab){ _goTab(tab); if(tab === 'settings') enhanceProSettings(); };
document.addEventListener('visibilitychange', () => {
  if(!document.hidden){ state = readState(); return; }
  if(has('cloudBackupWrite') && needsAutoBackup(cloudStatus(), isPro(), Date.now())){ manualBackup = false; bridge().cloudBackupWrite(collectBackup()); }
});
})();
