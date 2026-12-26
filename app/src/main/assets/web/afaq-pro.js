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
  const d = trialFor(plan); const price = priceText(plan);
  const per = plan === 'monthly' ? L('شهريًا', 'per month') : L('سنويًا', 'per year');
  const first = d ? L(`بعد ${d} أيام مجانية يصبح السعر ${price} ${per}، ويتجدد تلقائيًا.`, `After ${d} free days it's ${price} ${per}, renewing automatically.`)
                  : L(`${price} ${per}، يتجدد تلقائيًا.`, `${price} ${per}, renewing automatically.`);
  const cancel = d ? L('يمكنك الإلغاء من Google Play قبل نهاية التجربة دون أن يُخصم شيء.', 'Cancel in Google Play before the trial ends and you pay nothing.')
                   : L('يمكنك الإلغاء من Google Play متى شئت.', 'Cancel anytime in Google Play.');
  return `${first} ${cancel} ${L('يظهر السعر النهائي في Google Play.', 'Google Play shows the final price.')}`;
}
const FEATURES = () => [
  ['calendar', L('روتين يتكيّف مع يومك', 'A routine that adapts'), L('دوام، إجازة، يوم متعب، سفر: لكل نوع يوم هدف مختلف بلمسة واحدة', 'Work, off, tired, travel: a different target per day type, one tap')],
  ['moon', L('مناوبات ودوام ليلي', 'Shifts and night work'), L('4×4، صباحي وليلي، 12/36 أو نمطك الخاص، وينتهي يومك في الوقت الذي تختاره', '4×4, day/night, 12/36 or your own, and your day ends when you choose')],
  ['sun', L('عاداتك حول صلاتك', 'Habits around your prayers'), L('اربط أي عادة بأي صلاة، ويتحرك التذكير مع المواقيت طوال السنة', 'Link any habit to any prayer, with reminders that move all year')],
  ['leaf', L('إنقاذ يومك بلا حدود', 'Unlimited rough-day rescue'), L('نسخة أخف من عاداتك تُحتسب دون أن تنقطع السلسلة', 'A lighter version that counts and keeps your streak')],
  ['sparkle', L('مدرب وحصاد أسبوعي', 'Weekly coach and harvest'), L('أقوى يوم، أفضل وقت، الدوام مقابل الإجازة، واقتراح واحد', 'Best day, best time, work vs off, and one tip')],
  ['trending', L('تحليل كل عادة', 'Per-habit analytics'), L('قوة العادة، خريطة 6 أشهر، وأقوى أيامك', 'Strength, a 6-month map and your best days')],
  ['flag', L('11 برنامجًا جاهزًا', '11 ready programs'), L('نوم، قراءة، تسويف، استعداد لرمضان، وغيرها', 'Sleep, reading, procrastination, Ramadan prep and more')],
  ['target', L('أهداف بالعدد', 'Amount goals'), L('8 أكواب، 20 دقيقة، 10 صفحات، مع عدّاد في الرئيسية', '8 cups, 20 minutes, 10 pages, with a counter')],
  ['check-circle', L('عادات بلا حدود', 'Unlimited habits'), L('المجاني 5 عادات، وبرو بلا حدود', 'Free has 5, Pro has no limit')],
  ['cloud', L('نسخ سحابي مشفّر', 'Encrypted cloud backup'), L('على Google Drive، ولا يستطيع أحد غيرك قراءته', 'On Google Drive, readable only by you')],
  ['flower', L('6 ثيمات ألوان', '6 color themes'), L('غيّر مظهر آفاق كما تحب', 'Make Afaq yours')],
  ['zap', L('بلا إعلانات', 'No ads'), L('لا إعلانات إطلاقًا', 'Not a single ad')]
];
const COMPARE = () => [
  [L('عدد العادات', 'Habits'), L('5', '5'), L('بلا حدود', 'Unlimited')],
  [L('تتبع الصلاة والعبادات', 'Prayer and worship tracking'), '✓', '✓'],
  [L('جدولة ودوام وإجازة', 'Schedules, work/off days'), '✓', '✓'],
  [L('عذر اليوم (مرض، ظرف)', 'Excused day (illness)'), '✓', '✓'],
  [L('يوم متعب وسفر بأهداف مختلفة', 'Tired and travel day targets'), L('يوم متعب', 'Tired day'), '✓'],
  [L('إنقاذ اليوم', 'Rough-day rescue'), L('مرتان في الشهر', '2 a month'), L('بلا حدود', 'Unlimited')],
  [L('ربط العادات بالصلاة', 'Habits linked to prayers'), L('عادة واحدة', '1 habit'), L('كل العادات', 'All habits')],
  [L('مناوبات ونهاية يوم مخصصة', 'Shift rotations, custom day end'), '—', '✓'],
  [L('ابنِ يومي', 'Build my day'), '✓', L('مع العدّادات', 'With counters')],
  [L('حصاد الأسبوع', 'Weekly harvest'), L('الأساسي', 'Basics'), L('كامل ومشاركة', 'Full, shareable')],
  [L('خريطة 6 أشهر وأقوى أيامك', '6-month map, best days'), '—', '✓'],
  [L('المدرب الأسبوعي', 'Weekly coach'), '—', '✓'],
  [L('البرامج الجاهزة', 'Ready programs'), L('برنامجان', '2 programs'), L('11 برنامجًا', '11 programs')],
  [L('أهداف بالعدد', 'Amount goals'), '—', '✓'],
  [L('نسخة احتياطية في ملف', 'Backup to a file'), '✓', '✓'],
  [L('نسخ سحابي مشفّر', 'Cloud backup'), '—', '✓'],
  [L('الإعلانات', 'Ads'), L('بانر', 'Banner'), L('لا إعلانات', 'None')]
];
function sun(){ return `<svg class="pw-sun" viewBox="0 0 350 96" aria-hidden="true"><circle cx="175" cy="78" r="44" fill="#D6A262"/><circle cx="175" cy="78" r="30" fill="#EBC594"/><g stroke="#D6A262" stroke-width="3" stroke-linecap="round"><path d="M175 14v12M120 36l9 8M230 36l-9 8M98 66h12M240 66h12"/></g><path d="M0 78 C70 66 120 84 175 78 C230 72 280 86 350 76 L350 96 L0 96 Z" fill="#3E6A5E"/><path d="M0 88 C80 80 140 94 200 88 C260 82 300 92 350 86 L350 96 L0 96 Z" fill="#2B4A41"/></svg>`; }
function planBtn(p){
  const on = plan === p;
  const yearly = p === 'yearly';
  return `<button type="button" class="pw-plan${on ? ' on' : ''}" aria-pressed="${on}" onclick="afaqProPick('${p}')">
    <span class="pw-plan-txt"><b>${yearly ? L('سنوي', 'Yearly') : L('شهري', 'Monthly')}</b><small>${yearly ? L('دفعة واحدة كل عام', 'Billed once a year') : L('ألغِ متى شئت', 'Cancel anytime')}</small></span>
    <span class="pw-plan-price">${yearly ? `<em>${L('الأوفر', 'Best value')}</em>` : ''}<b>${priceText(p)}</b></span></button>`;
}
function paywallHtml(source){
  const d = trialFor(plan);
  const custom = window.AFAQ_P4 && typeof window.AFAQ_P4.paywallHead === 'function' ? window.AFAQ_P4.paywallHead(source) : null;
  const head = custom || [L('يومك يتغيّر، وروتينك يتكيّف معك', 'Your day changes, and your routine adapts'), L('آفاق برو: مناوبات، مواقيت صلاة، إنقاذ يومك، ومدرب يفهم أسبوعك.', 'Afaq Pro: shifts, prayer times, rough-day rescue and a coach that gets your week.')];
  const preview = source!=='launch' && window.AFAQ_P3 && typeof window.AFAQ_P3.paywallPreview === 'function' ? window.AFAQ_P3.paywallPreview() : '';
  return `<div class="pw">
    <div class="pw-top"><button type="button" class="pw-link" onclick="afaqProRestore()">${L('استعادة المشتريات', 'Restore purchases')}</button>
      <button type="button" class="pw-x" aria-label="${L('إغلاق', 'Close')}" onclick="afaqCloseTopSheet()"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="pw-hero">${sun()}<h2>${head[0]}</h2><p>${head[1]}</p></div>
    ${preview ? `<div class="pw-preview"><small>${L('هذه خريطة عادتك من بياناتك أنت. مع برو ترى 6 أشهر، وأقوى أيامك، والارتباط بين عاداتك.', 'This is your own habit map. With Pro you see 6 months, your best days and how your habits connect.')}</small>${preview}</div>` : ''}
    <div class="pw-feats">${FEATURES().map(f => `<div class="pw-feat">${ic(f[0])}<b>${f[1]}</b><small>${f[2]}</small></div>`).join('')}</div>
    <div class="pw-plans" id="pwPlans">${planBtn('yearly')}${planBtn('monthly')}</div>
    <button type="button" class="btn btn-primary pw-cta" id="pwCta" onclick="afaqProBuy()">${d ? L(`ابدأ ${d} أيام مجانية`, `Start ${d} free days`) : L('اشترك', 'Subscribe')}</button>
    <p class="pw-fine" id="pwFine">${fineText()}</p>
    <div class="pw-compare"><div class="pw-crow head"><span></span><b>${L('مجاني', 'Free')}</b><b>${L('برو', 'Pro')}</b></div>${COMPARE().map(r => `<div class="pw-crow"><span>${r[0]}</span><b>${r[1]}</b><b class="pro">${r[2]}</b></div>`).join('')}</div>
    <p class="pw-fine">${L('بياناتك محلية ما لم تختر النسخ السحابي.', 'Your data stays local unless you choose cloud backup.')}</p></div>`;
}
function openPaywall(source){
  if(isPro()){ toast(L('برو مفعّل لديك ✓', 'Pro is already on ✓')); return; }
  prices = readPrices();
  paywallOpen = true;
  const sh = afaqOpenSheet(paywallHtml(source), () => { paywallOpen = false; });
  sh.classList.add('pw-sheet'); sh.dataset.source = source || '';
}
function rerenderPaywall(){
  const sh = document.querySelector('.v2-sheet.pw-sheet'); if(!sh) return;
  const plans = sh.querySelector('#pwPlans'); if(plans) plans.innerHTML = planBtn('yearly') + planBtn('monthly');
  const fine = sh.querySelector('#pwFine'); if(fine) fine.innerHTML = fineText();
  const cta = sh.querySelector('#pwCta'); const d = trialFor(plan);
  if(cta) cta.textContent = d ? L(`ابدأ ${d} أيام مجانية`, `Start ${d} free days`) : L('اشترك', 'Subscribe');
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
  return d.toLocaleString(AR() ? 'ar-EG' : 'en-US', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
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
