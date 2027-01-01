/* ============================================================
   آفاق برو 2.3 — يومك يتغيّر، وروتينك يتكيّف معك
   أنواع الأيام (دوام/إجازة/متعب/سفر/عذر)، إنقاذ اليوم، المناوبات،
   مواقيت الصلاة محليًا، تذكير لكل عادة، "ابنِ يومي"، حصاد الأسبوع،
   وبرامج جديدة. يُحمَّل بعد afaq-pro3.js. لا يغيّر أي مفتاح موجود.
   ============================================================ */
(function(){
'use strict';

const AR = () => currentLang() === 'ar';
const L = (ar, en) => AR() ? ar : en;
const esc = s => escapeHtml(s);
const bridge = () => window.AfaqAndroid || null;
const has = fn => { const b = bridge(); return !!(b && typeof b[fn] === 'function'); };
const isPro = () => !!(window.afaqIsPro && window.afaqIsPro());
const haptic = k => { if(typeof window.afaqHaptic === 'function') window.afaqHaptic(k); };
const paywall = src => window.afaqOpenPaywall && window.afaqOpenPaywall(src);
const E = () => window.AFAQ_P3;
const K4 = { PRAYER: P + 'prayer', MODE: P + 'day_mode', SHIFT: P + 'shift', RESCUE: P + 'rescue_uses', BUILT: P + 'built_day', REPORT: P + 'report_seen', DAYEND: P + 'day_end' };
const FREE_RESCUES = 2;

/* ---------- day end hour (Pro): يومك ينتهي الساعة اللي تختارها ---------- */
const _todayKey = todayKey, _dateKeyOffset = dateKeyOffset;
function dayEnd(){ if(!isPro()) return 0; const h = Number(getData(K4.DAYEND, 0)); return h >= 0 && h <= 6 ? h : 0; }
function shifted(){ const d = new Date(); const h = dayEnd(); if(h) d.setTime(d.getTime() - h * 3600000); return d; }
const kOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
window.todayKey = todayKey = function(){ return dayEnd() ? kOf(shifted()) : _todayKey(); };
window.dateKeyOffset = dateKeyOffset = function(offset){ if(!dayEnd()) return _dateKeyOffset(offset); const d = shifted(); d.setDate(d.getDate() - offset); return kOf(d); };

const PT = (function(){
  const dtr = d => d * Math.PI / 180, rtd = r => r * 180 / Math.PI;
  const sin = d => Math.sin(dtr(d)), cos = d => Math.cos(dtr(d)), tan = d => Math.tan(dtr(d));
  const asin = x => rtd(Math.asin(x)), acos = x => rtd(Math.acos(Math.max(-1, Math.min(1, x)))), atan2 = (y, x) => rtd(Math.atan2(y, x)), acot = x => rtd(Math.atan(1 / x));
  const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };
  const METHODS = { mwl: { f: 18, i: 17 }, isna: { f: 15, i: 15 }, egypt: { f: 19.5, i: 17.5 }, makkah: { f: 18.5, im: 90 }, karachi: { f: 18, i: 18 }, uae: { f: 18.2, i: 18.2 }, kuwait: { f: 18, i: 17.5 }, qatar: { f: 18, im: 90 }, turkey: { f: 18, i: 17 } };
  function julian(y, m, d){ if(m <= 2){ y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
  function sunPos(jd){ const D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360), L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * D;
    const RA = atan2(cos(e) * sin(L), cos(L)) / 15, eqt = q / 15 - fix(RA, 24), decl = asin(sin(e) * sin(L)); return { decl, eqt }; }
  function times(date, lat, lng, tz, methodId, asrFactor){
    const M = METHODS[methodId] || METHODS.mwl; const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
    const mid = t => fix(12 - sunPos(jd + t).eqt, 24);
    const angleTime = (ang, t, ccw) => { const d = sunPos(jd + t).decl, noon = mid(t); const T = acos((-sin(ang) - sin(d) * sin(lat)) / (cos(d) * cos(lat))) / 15; return noon + (ccw ? -T : T); };
    const asrT = (f, t) => { const d = sunPos(jd + t).decl; const ang = -acot(f + tan(Math.abs(lat - d))); return angleTime(ang, t); };
    let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, isha: 18 };
    for(let it = 0; it < 2; it++){ const p = k => t[k] / 24;
      t = { fajr: angleTime(M.f, p('fajr'), true), sunrise: angleTime(0.833, p('sunrise'), true), dhuhr: mid(p('dhuhr')), asr: asrT(asrFactor || 1, p('asr')), sunset: angleTime(0.833, p('sunset')), isha: M.im ? 0 : angleTime(M.i, p('isha')) }; }
    const adj = tz - lng / 15; const out = {};
    Object.keys(t).forEach(k => { out[k] = t[k] + adj; });
    out.maghrib = out.sunset; if(M.im) out.isha = out.maghrib + M.im / 60;
    const r = {}; ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(k => { r[k] = Math.round(fix(out[k], 24) * 60); });
    return r;
  }
  return { times, METHODS };
})();

/* ---------- habit templates (new ids beside the old six) ---------- */
const TPL = [
  ['quran', 'ورد القرآن', 'Quran reading', 'book-open'], ['dhikr', 'أذكار الصباح والمساء', 'Morning and evening adhkar', 'sun'],
  ['exercise', 'رياضة', 'Exercise', 'walk'], ['sleep', 'نوم مبكر', 'Early sleep', 'moon'], ['english', 'تعلّم الإنجليزية', 'Learn English', 'chat'],
  ['gratitude', 'امتنان', 'Gratitude', 'flower'], ['nophone', 'ساعة بلا جوال', 'Phone-free hour', 'phone-off'], ['family', 'اتصال بالأهل', 'Call family', 'chat']
];
try{ TPL.forEach(([id, ar, en, icon]) => { if(!HABITS_DATA.ar.some(h => h.id === id)){ HABITS_DATA.ar.push({ id, label: ar, icon }); HABITS_DATA.en.push({ id, label: en, icon }); } }); }catch(e){}

/* ---------- prayer times ---------- */
const CITIES = [
  ['dubai', 'دبي', 'Dubai', 25.2048, 55.2708, 'uae'], ['abudhabi', 'أبوظبي', 'Abu Dhabi', 24.4539, 54.3773, 'uae'], ['sharjah', 'الشارقة', 'Sharjah', 25.3463, 55.4209, 'uae'],
  ['alain', 'العين', 'Al Ain', 24.2075, 55.7447, 'uae'], ['rak', 'رأس الخيمة', 'Ras Al Khaimah', 25.8007, 55.9762, 'uae'], ['fujairah', 'الفجيرة', 'Fujairah', 25.1288, 56.3265, 'uae'],
  ['riyadh', 'الرياض', 'Riyadh', 24.7136, 46.6753, 'makkah'], ['jeddah', 'جدة', 'Jeddah', 21.4858, 39.1925, 'makkah'], ['makkah', 'مكة', 'Makkah', 21.3891, 39.8579, 'makkah'],
  ['madinah', 'المدينة', 'Madinah', 24.5247, 39.5692, 'makkah'], ['dammam', 'الدمام', 'Dammam', 26.4207, 50.0888, 'makkah'], ['kuwait', 'الكويت', 'Kuwait City', 29.3759, 47.9774, 'kuwait'],
  ['doha', 'الدوحة', 'Doha', 25.2854, 51.531, 'qatar'], ['manama', 'المنامة', 'Manama', 26.2285, 50.586, 'mwl'], ['muscat', 'مسقط', 'Muscat', 23.588, 58.3829, 'mwl'],
  ['amman', 'عمّان', 'Amman', 31.9539, 35.9106, 'mwl'], ['damascus', 'دمشق', 'Damascus', 33.5138, 36.2765, 'mwl'], ['aleppo', 'حلب', 'Aleppo', 36.2021, 37.1343, 'mwl'],
  ['beirut', 'بيروت', 'Beirut', 33.8938, 35.5018, 'mwl'], ['baghdad', 'بغداد', 'Baghdad', 33.3152, 44.3661, 'mwl'], ['cairo', 'القاهرة', 'Cairo', 30.0444, 31.2357, 'egypt'],
  ['istanbul', 'إسطنبول', 'Istanbul', 41.0082, 28.9784, 'turkey'],
  ['ajman', 'عجمان', 'Ajman', 25.4052, 55.5136, 'uae'], ['taif', 'الطائف', 'Taif', 21.4373, 40.5127, 'makkah'], ['tabuk', 'تبوك', 'Tabuk', 28.3838, 36.555, 'makkah'], ['abha', 'أبها', 'Abha', 18.2164, 42.5053, 'makkah'],
  ['salalah', 'صلالة', 'Salalah', 17.0151, 54.0924, 'mwl'], ['sanaa', 'صنعاء', 'Sanaa', 15.3694, 44.191, 'mwl'], ['aden', 'عدن', 'Aden', 12.7855, 45.0187, 'mwl'],
  ['jerusalem', 'القدس', 'Jerusalem', 31.7683, 35.2137, 'mwl'], ['gaza', 'غزة', 'Gaza', 31.5017, 34.4668, 'mwl'], ['irbid', 'إربد', 'Irbid', 32.5556, 35.85, 'mwl'],
  ['homs', 'حمص', 'Homs', 34.7324, 36.7137, 'mwl'], ['latakia', 'اللاذقية', 'Latakia', 35.5317, 35.7901, 'mwl'],
  ['basra', 'البصرة', 'Basra', 30.5085, 47.7804, 'mwl'], ['mosul', 'الموصل', 'Mosul', 36.34, 43.13, 'mwl'], ['erbil', 'أربيل', 'Erbil', 36.1911, 44.0092, 'mwl'],
  ['alexandria', 'الإسكندرية', 'Alexandria', 31.2001, 29.9187, 'egypt'], ['khartoum', 'الخرطوم', 'Khartoum', 15.5007, 32.5599, 'egypt'], ['tripoli', 'طرابلس (ليبيا)', 'Tripoli (Libya)', 32.8872, 13.1913, 'egypt'], ['benghazi', 'بنغازي', 'Benghazi', 32.1167, 20.0667, 'egypt'],
  ['tunis', 'تونس', 'Tunis', 36.8065, 10.1815, 'mwl'], ['algiers', 'الجزائر', 'Algiers', 36.7538, 3.0588, 'mwl'], ['oran', 'وهران', 'Oran', 35.6969, -0.6331, 'mwl'],
  ['casablanca', 'الدار البيضاء', 'Casablanca', 33.5731, -7.5898, 'mwl'], ['rabat', 'الرباط', 'Rabat', 34.0209, -6.8416, 'mwl']
];
const METHOD_NAMES = () => ({ uae: L('الإمارات (الهيئة العامة)', 'UAE (GAIAE)'), makkah: L('أم القرى', 'Umm al-Qura'), mwl: L('رابطة العالم الإسلامي', 'Muslim World League'), egypt: L('الهيئة المصرية', 'Egyptian Authority'), kuwait: L('الكويت', 'Kuwait'), qatar: L('قطر', 'Qatar'), karachi: L('كراتشي', 'Karachi'), isna: L('أمريكا الشمالية', 'ISNA'), turkey: L('تركيا', 'Turkey') });
const PNAMES = () => ({ fajr: L('الفجر', 'Fajr'), dhuhr: L('الظهر', 'Dhuhr'), asr: L('العصر', 'Asr'), maghrib: L('المغرب', 'Maghrib'), isha: L('العشاء', 'Isha'), sunrise: L('الشروق', 'Sunrise') });
function prayerCfg(){ return getData(K4.PRAYER, null); }
function prayerOn(k){
  const c = prayerCfg(); if(!c || typeof c.lat !== 'number') return null;
  const d = (() => { const [y, m, dd] = k.split('-').map(Number); return new Date(y, m - 1, dd, 12); })();
  const tz = -d.getTimezoneOffset() / 60;
  return PT.times(d, c.lat, c.lng, tz, c.method || 'mwl', c.asr === 2 ? 2 : 1);
}
const fmt = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mi = m % 60; if(!AR()) return String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0'); return (h % 12 || 12) + ':' + String(mi).padStart(2, '0') + (h < 12 ? ' ص' : ' م'); };
window.afaqP4PrayerSetup = function(){
  const c = prayerCfg() || {}; const MN = METHOD_NAMES();
  window.__p4City = function(id){ const ct = CITIES.find(x => x[0] === id); if(!ct) return; const cur = prayerCfg() || {};
    setData(K4.PRAYER, { city: id, lat: ct[3], lng: ct[4], method: cur.city === id && cur.method ? cur.method : ct[5], asr: cur.asr || 1 }); haptic('tap'); renderPrayerSheet(); };
  window.__p4Method = function(m){ const cur = prayerCfg(); if(!cur) return; cur.method = m; setData(K4.PRAYER, cur); renderPrayerSheet(); };
  window.__p4Asr = function(a){ const cur = prayerCfg(); if(!cur) return; cur.asr = a; setData(K4.PRAYER, cur); renderPrayerSheet(); };
  window.__p4PrayerDone = function(){ afaqCloseTopSheet(); syncAlarms(); refresh(); showToast(L('حُفظت مواقيت الصلاة ✓', 'Prayer times saved ✓')); };
  function renderPrayerSheet(){
    const b = document.getElementById('p4PrayerBody'); if(!b) return; const cfg = prayerCfg(); const t = cfg ? prayerOn(todayKey()) : null;
    b.innerHTML = `<h3>${L('مواقيت الصلاة', 'Prayer times')}</h3><p class="sub">${L('تُحسب على جوالك دون إنترنت ودون إذن الموقع. اختر مدينتك وطريقة الحساب المعتمدة لديك.', 'Calculated on your phone, with no internet or location permission. Pick your city and local method.')}</p>
      <div class="p3-lbl">${L('المدينة', 'City')}</div><div class="p3-chips">${CITIES.map(x => `<button type="button" class="p3-chip${cfg && cfg.city === x[0] ? ' on' : ''}" aria-pressed="${!!(cfg && cfg.city === x[0])}" onclick="__p4City('${x[0]}')">${AR() ? x[1] : x[2]}</button>`).join('')}</div>
      ${cfg ? `<div class="p3-lbl">${L('طريقة الحساب', 'Method')}</div><div class="p3-chips">${Object.keys(MN).map(m => `<button type="button" class="p3-chip${cfg.method === m ? ' on' : ''}" onclick="__p4Method('${m}')">${MN[m]}</button>`).join('')}</div>
      <div class="p3-lbl">${L('العصر', 'Asr')}</div><div class="p3-chips"><button type="button" class="p3-chip${cfg.asr !== 2 ? ' on' : ''}" onclick="__p4Asr(1)">${L('الجمهور', 'Standard')}</button><button type="button" class="p3-chip${cfg.asr === 2 ? ' on' : ''}" onclick="__p4Asr(2)">${L('الحنفي', 'Hanafi')}</button></div>
      <div class="p4-ptimes">${['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(p => `<div><small>${PNAMES()[p]}</small><b>${fmt(t[p])}</b></div>`).join('')}</div>
      <p class="p3-note">${L('الفرق بدقيقة أو دقيقتين عن مسجدك أمر طبيعي بحسب طريقة الحساب.', 'A minute or two off from your mosque is normal, depending on the method.')}</p>` : ''}
      <div class="btn-row"><button class="btn btn-primary" onclick="__p4PrayerDone()">${L('تم', 'Done')}</button></div>`;
  }
  const sh = window.afaqOpenSheet('<div id="p4PrayerBody"></div>'); sh.classList.add('p3-sheet'); renderPrayerSheet();
};

/* ---------- day modes ---------- */
const MODE_LIST = () => [['work', L('دوام', 'Work'), false], ['off', L('إجازة', 'Day off'), false], ['tired', L('متعب', 'Tired'), true], ['travel', L('سفر', 'Travel'), true]];
function modeOf(k){ return E().dayMode(k); }
function monthKey(){ return todayKey().slice(0, 7); }
function rescuesLeft(){ if(isPro()) return Infinity; const u = getData(K4.RESCUE, {}); return Math.max(0, FREE_RESCUES - (u[monthKey()] || 0)); }
function setMode(k, mode){
  const modes = getData(K4.MODE, {}); const flex = getData(K.FLEX_DAYS, {});
  if(mode === 'work' || mode === 'off'){ delete modes[k]; flex[k] = mode; setData(K.FLEX_DAYS, flex); }
  else modes[k] = mode;
  setData(K4.MODE, modes); E().bust();
}
window.afaqP4Mode = function(mode){
  const t = todayKey(); const cur = modeOf(t);
  if(mode === cur) return;
  if(mode === 'tired'){ openRescue(); return; }
  if(['busy','exam','ramadan','night','morning','evening','travel'].includes(mode) && !isPro()){ paywall('modes'); return; }
  setMode(t, mode); haptic('tap'); refresh(); syncAlarms();
};
function modesBar(){
  const t = todayKey(), cur = modeOf(t), pro = isPro();
  return `<div class="p4-modes" id="p4Modes" role="group" aria-label="${L('نوع يومك', 'Your day type')}"><span class="p4-modes-l">${L('يومك اليوم', 'Today is')}</span>
    ${MODE_LIST().map(([k, t2, proOnly]) => `<button type="button" class="p4-mode${cur === k ? ' on' : ''}" aria-pressed="${cur === k}" onclick="afaqP4Mode('${k}')">${t2}${proOnly && !pro && k === 'travel' ? ' 🔒' : ''}</button>`).join('')}
    ${cur === 'excused' ? `<button type="button" class="p4-mode on" onclick="afaqP4Unexcuse()">${L('عذر', 'Excused')} ×</button>` : ''}</div>
    ${cur === 'tired' ? `<p class="p4-modenote">${L('يوم مخفف: أصبحت عاداتك بنسخة أصغر، وتُحتسب لك دون أن تنقطع السلسلة.', 'Light day: your habits are smaller today and still keep your streak.')}</p>` : ''}
    ${cur === 'excused' ? `<p class="p4-modenote">${L('عذر اليوم: لا عادة مطلوبة، وسلاسلك محفوظة. نسأل الله لك العافية.', 'Excused today: nothing is due and your streaks are safe.')}</p>` : ''}`;
}
window.afaqP4Unexcuse = function(){ const t = todayKey(); const m = getData(K4.MODE, {}); delete m[t]; setData(K4.MODE, m); E().bust(); refresh(); syncAlarms(); };

/* ---------- rescue my day + excused day ---------- */
function liteText(id){
  const g = (() => { const s = E().sched(id); return s.goal && s.goal.amount > 1 ? s.goal : null; })();
  const s = E().sched(id); const mt = s.modes && s.modes.tired;
  if(mt && mt.skip) return L('تتخطاها اليوم', 'Skipped today');
  if(g && isPro()){ const a = mt && mt.amount ? mt.amount : Math.max(1, Math.round(g.amount / 4)); return `${a} ${esc(g.unit)} ${L('بدل', 'instead of')} ${g.amount}`; }
  return L('أصغر نسخة: تكفي دقيقتان', 'Tiniest version: two minutes');
}
function openRescue(){
  const t = todayKey(); const due = E().selected().filter(id => E().isDue(id, t) && !E().doneOn(id, t)); const left = rescuesLeft();
  window.__p4RescueGo = function(){
    if(!isPro()){ const u = getData(K4.RESCUE, {}); if((u[monthKey()] || 0) >= FREE_RESCUES){ afaqCloseTopSheet(); paywall('rescue'); return; } u[monthKey()] = (u[monthKey()] || 0) + 1; setData(K4.RESCUE, u); }
    setMode(t, 'tired'); afaqCloseTopSheet(); haptic('success'); showToast(L('خفّفنا يومك ✓ كل خطوة صغيرة تُحتسب', 'Day lightened ✓ any small step counts')); refresh(); syncAlarms();
  };
  window.__p4Excuse = function(){ setMode(t, 'excused'); afaqCloseTopSheet(); haptic('tap'); showToast(L('سجّلنا عذر اليوم، وسلاسلك في أمان.', 'Excused today. Your streaks are safe.')); refresh(); syncAlarms(); };
  const sh = window.afaqOpenSheet(`<h3>${L('هل أتعبك اليوم؟', 'Rough day?')}</h3>
    <p class="sub">${L('لنخفّف عاداتك اليوم بدل أن تتركها. الإنجاز المخفف يُحتسب لسلسلتك، ويُعلَّم "مخفف" في التقارير.', 'Let\'s shrink today\'s habits instead of dropping them. Light wins keep your streak and show as "light" in reports.')}</p>
    ${due.length ? `<div class="p4-lite">${due.map(id => `<div><b>${esc(E().label(id))}</b><span>${liteText(id)}</span></div>`).join('')}</div>` : `<p class="p3-note">${L('لا عادات متبقية لليوم.', 'Nothing left for today.')}</p>`}
    <div class="btn-row"><button class="btn btn-primary" onclick="__p4RescueGo()">${L('خفّفها كلها', 'Lighten them all')}</button></div>
    <p class="p3-note" style="text-align:center">${isPro() ? '' : left > 0 ? L(`بقي لك ${left} من ${FREE_RESCUES} هذا الشهر في النسخة المجانية، وبلا حدود مع برو.`, `${left} of ${FREE_RESCUES} left this month on free; unlimited with Pro.`) : L('استنفدت مرات هذا الشهر في النسخة المجانية، وهي بلا حدود مع برو.', 'Free uses are done this month. Unlimited with Pro.')}</p>
    <button type="button" class="p3-lockrow" onclick="__p4Excuse()">${L('مريض أو لديك ظرف؟ سجّل "عذر اليوم": لا عادة مطلوبة وسلاسلك محفوظة. مجاني دائمًا.', 'Sick or something came up? Mark today excused: nothing due, streaks safe. Always free.')}</button>`);
  sh.classList.add('p3-sheet');
}
window.afaqP4Rescue = openRescue;

/* ---------- shift rotations (Pro) ---------- */
const PRESETS = () => [
  ['4x4', L('4 أيام دوام و4 إجازة', '4 on, 4 off'), ['work', 'work', 'work', 'work', 'off', 'off', 'off', 'off']],
  ['2d2n4', L('يومان صباحي، ويومان ليلي، و4 إجازة', '2 days, 2 nights, 4 off'), ['day', 'day', 'night', 'night', 'off', 'off', 'off', 'off']],
  ['12x36', L('12 ساعة دوام و36 ساعة راحة', '12 on, 36 off'), ['work', 'off']],
  ['7x7', L('7 أيام دوام و7 إجازة', '7 on, 7 off'), ['work', 'work', 'work', 'work', 'work', 'work', 'work', 'off', 'off', 'off', 'off', 'off', 'off', 'off']],
  ['5x2', L('5 أيام دوام ويوما إجازة', '5 on, 2 off'), ['work', 'work', 'work', 'work', 'work', 'off', 'off']],
  ['3x3', L('3 أيام دوام و3 إجازة', '3 on, 3 off'), ['work', 'work', 'work', 'off', 'off', 'off']]
];
const KIND_TXT = () => ({ work: L('دوام', 'Work'), day: L('صباحي', 'Day'), night: L('ليلي', 'Night'), off: L('إجازة', 'Off') });
let shiftDraft = null;
window.afaqP4ShiftSetup = function(){
  if(!isPro()){ paywall('shifts'); return; }
  const cur = getData(K4.SHIFT, null);
  shiftDraft = cur && Array.isArray(cur.pattern) ? JSON.parse(JSON.stringify(cur)) : { pattern: PRESETS()[0][2].slice(), start: todayKey(), preset: '4x4' };
  const sh = window.afaqOpenSheet('<div id="p4ShiftBody"></div>'); sh.classList.add('p3-sheet'); renderShift();
};
function renderShift(){
  const b = document.getElementById('p4ShiftBody'); if(!b || !shiftDraft) return; const KT = KIND_TXT(); const de = Number(getData(K4.DAYEND, 0)) || 0;
  const next = Array.from({ length: 14 }, (_, i) => { const k = (() => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + i); return kOf(d); })();
    const n = Math.round((new Date(k + 'T12:00') - new Date(shiftDraft.start + 'T12:00')) / 86400000); const kind = shiftDraft.pattern[((n % shiftDraft.pattern.length) + shiftDraft.pattern.length) % shiftDraft.pattern.length];
    return `<div class="p4-cal ${kind}"><small>${new Date(k + 'T12:00').toLocaleDateString(AR() ? 'ar-EG-u-nu-latn' : 'en-US', { weekday: 'short' })}</small><b>${Number(k.slice(8))}</b><span>${KT[kind]}</span></div>`; }).join('');
  b.innerHTML = `<h3>${L('جدول المناوبات', 'Shift rotation')}</h3><p class="sub">${L('اختر نمطك، وسيعرف التطبيق كل يوم إن كان دوامًا أو إجازة. يمكنك تغيير أي يوم بلمسة من الرئيسية.', 'Pick your pattern and Afaq knows each day. You can still change any single day from home.')}</p>
    <div class="p3-chips">${PRESETS().map(([id, t, pat]) => `<button type="button" class="p3-chip${shiftDraft.preset === id ? ' on' : ''}" onclick="afaqP4ShiftPreset('${id}')">${t}</button>`).join('')}<button type="button" class="p3-chip${shiftDraft.preset === 'custom' ? ' on' : ''}" onclick="afaqP4ShiftPreset('custom')">${L('نمط خاص', 'Custom')}</button></div>
    ${shiftDraft.preset === 'custom' ? `<div class="p3-lbl">${L('اضغط على اليوم لتغييره، وأضف أيامًا أو احذفها', 'Tap a day to change it; add or remove days')}</div><div class="p4-pattern">${shiftDraft.pattern.map((k, i) => `<button type="button" class="p4-cal ${k}" onclick="afaqP4ShiftCycle(${i})"><b>${i + 1}</b><span>${KT[k]}</span></button>`).join('')}</div>
      <div class="btn-row"><button class="btn btn-outline" onclick="afaqP4ShiftLen(-1)">${L('احذف يومًا', 'Remove day')}</button><button class="btn btn-outline" onclick="afaqP4ShiftLen(1)">${L('أضف يومًا', 'Add day')}</button></div>` : ''}
    <div class="p3-lbl">${L('أول يوم في النمط', 'First day of the pattern')}</div><input type="date" id="p4ShiftStart" aria-label="${L('أول يوم في النمط', 'First day of the pattern')}" class="p4-date" value="${esc(shiftDraft.start)}" onchange="afaqP4ShiftStart(this.value)">
    <div class="p3-lbl">${L('الأسبوعان القادمان', 'Next two weeks')}</div><div class="p4-next">${next}</div>
    <div class="p3-lbl">${L('ينتهي يومك في الساعة', 'Your day ends at')}</div>
    <div class="p3-chips">${[0, 2, 4, 6].map(h => `<button type="button" class="p3-chip${de === h ? ' on' : ''}" onclick="afaqP4DayEnd(${h})">${h === 0 ? L('12 منتصف الليل', 'Midnight') : L(`${h} فجرًا`, `${h} AM`)}</button>`).join('')}</div>
    <p class="p3-note">${L('للدوام الليلي: ما تسجّله قبل هذه الساعة يُحتسب لليوم السابق.', 'For night shifts: what you log before this hour counts for the previous day.')}</p>
    <div class="btn-row">${getData(K4.SHIFT, null) ? `<button class="btn btn-outline" onclick="afaqP4ShiftOff()">${L('أوقف المناوبات', 'Turn off')}</button>` : ''}<button class="btn btn-primary" onclick="afaqP4ShiftSave()">${L('حفظ', 'Save')}</button></div>`;
}
window.afaqP4ShiftPreset = function(id){ if(id === 'custom'){ shiftDraft.preset = 'custom'; } else { const p = PRESETS().find(x => x[0] === id); if(p){ shiftDraft.preset = id; shiftDraft.pattern = p[2].slice(); } } haptic('tap'); renderShift(); };
window.afaqP4ShiftCycle = function(i){ const order = ['work', 'day', 'night', 'off']; shiftDraft.pattern[i] = order[(order.indexOf(shiftDraft.pattern[i]) + 1) % order.length]; haptic('tap'); renderShift(); };
window.afaqP4ShiftLen = function(d){ if(d > 0 && shiftDraft.pattern.length < 28) shiftDraft.pattern.push('off'); if(d < 0 && shiftDraft.pattern.length > 2) shiftDraft.pattern.pop(); renderShift(); };
window.afaqP4ShiftStart = function(v){ if(/^\d{4}-\d{2}-\d{2}$/.test(v)){ shiftDraft.start = v; renderShift(); } };
window.afaqP4DayEnd = function(h){ setData(K4.DAYEND, h); haptic('tap'); renderShift(); };
window.afaqP4ShiftSave = function(){ setData(K4.SHIFT, shiftDraft); E().bust(); afaqCloseTopSheet(); showToast(L('حُفظ جدول المناوبات ✓', 'Shift rotation saved ✓')); haptic('success'); refresh(); syncAlarms(); };
window.afaqP4ShiftOff = function(){ localStorage.removeItem(K4.SHIFT); E().bust(); afaqCloseTopSheet(); refresh(); };

/* ---------- reminders for each habit ---------- */
function syncAlarms(){
  if(!has('scheduleHabitAlarms')) return;
  const out = []; const now = Date.now(); const selected=E().selected(); const labels=new Map(selected.map(id=>[id,E().label(id)]));
  for(let off = 0; off < 35; off++){
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + off); const k = kOf(d); const pt = prayerOn(k);
    const month=typeof window!=='undefined' ? window.AfaqMonth : null;
    if(month?.day(k)){
      const names={suhoor:L('وقت السحور','Suhoor'),iftar:L('استعد للإفطار','Prepare for iftar'),reading:L('ورد القرآن','Quran reading')};
      const notes={suhoor:L('نحو 45 دقيقة قبل الفجر','About 45 minutes before Fajr'),iftar:L('نحو 10 دقائق قبل المغرب','About 10 minutes before Maghrib'),reading:L('لحظات هادئة لوردك اليومي','Time for your daily reading')};
      for(const [kind,m] of month.alerts(k,pt)){
        const at=new Date(d);at.setHours(0,m,0,0);
        if(at.getTime()>now)out.push({at:at.getTime(),day:k,t:names[kind],b:notes[kind]});
      }
    }
    selected.forEach(id => {
      const s = E().sched(id); if(!E().isDue(id, k)) return; if(off === 0 && E().doneOn(id, todayKey())) return;
      let min = null;
      if(s.tod === 'prayer' && s.prayer && s.remindPrayer && pt) min = pt[s.prayer.p] + (s.prayer.off || 0);
      else if(s.tod !== 'prayer' && s.remind && /^\d{2}:\d{2}$/.test(s.remind)){ const [h, m] = s.remind.split(':').map(Number); min = h * 60 + m; }
      if(min === null) return;
      if(id==='water'&&month?.day(k)&&month.quiet()){
        if(!pt)return;
        if(min>=pt.fajr&&min<=pt.maghrib) min=pt.maghrib+30;
      }
      const at = new Date(d); at.setHours(0, 0, 0, 0); at.setMinutes(min); if(at.getTime() <= now) return;
      const g = E().goalFor(id, k);
      out.push({ at: at.getTime(), id, day:k, ar:AR(), goal:g?.amount||1, t: L(`حان وقت: ${labels.get(id)}`, `Time for: ${labels.get(id)}`), b: g && g.amount > 1 ? L(`هدفك اليوم ${g.amount} ${g.unit}`, `Today's goal: ${g.amount} ${g.unit}`) : L('خطوة صغيرة الآن تُحدث فرقًا.', 'A small step now makes a difference.') });
    });
  }
  out.sort((a, b) => a.at - b.at);
  try{ bridge().scheduleHabitAlarms(JSON.stringify(out.slice(0, 1800))); }catch(e){}
  return out;
}

/* ---------- build my day (ابنِ يومي) ---------- */
const GOALS = () => [
  ['quran', L('القرآن', 'Quran'), [2, 4, 10], L('صفحة', 'pages')], ['reading', L('القراءة', 'Reading'), [5, 10, 20], L('صفحة', 'pages')],
  ['exercise', L('الرياضة', 'Exercise'), [10, 20, 40], L('دقيقة', 'minutes')], ['sleep', L('نوم أفضل', 'Better sleep'), [1, 1, 1], ''],
  ['water', L('شرب الماء', 'Water'), [8, 8, 8], L('كوب', 'cups')], ['english', L('اللغة الإنجليزية', 'English'), [10, 15, 25], L('دقيقة', 'minutes')],
  ['breathe', L('الهدوء', 'Calm'), [2, 5, 10], L('دقيقة', 'minutes')], ['family', L('الأهل', 'Family'), [1, 1, 1], '']
];
const WORK_PRESETS = [['07:00', '15:00'], ['08:00', '17:00'], ['09:00', '18:00'], ['19:00', '07:00'], ['22:00', '06:00']];
let bd = null;
function hm(min){ min = ((min % 1440) + 1440) % 1440; return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); }
function toMin(t){ const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? (Number(m[1]) * 60 + Number(m[2])) % 1440 : null; }
function fmtHm(t){ const m = toMin(t); return m === null ? '' : fmt(m); }
/* is minute x inside [a, b) on a 24h clock, also when the range crosses midnight */
function inRange(x, a, b){ x = ((x % 1440) + 1440) % 1440; if(a === b) return false; return a < b ? x >= a && x < b : x >= a || x < b; }
function bdWindows(){
  const W = toMin(bd.wake) ?? 390; const B = ((W - 510) % 1440 + 1440) % 1440; // 8.5 hours of sleep
  const hasWork = bd.work !== 'none'; const S = hasWork ? toMin(bd.workStart) : null, En = hasWork ? toMin(bd.workEnd) : null;
  const work = hasWork && S !== null && En !== null && S !== En ? [S, En] : null;
  return { W, B, work };
}
function freeAt(m, win){ return !inRange(m, win.B, win.W) && !(win.work && inRange(m, win.work[0], win.work[1])); }
function nextFree(m, win){ for(let i = 0; i < 48; i++){ const x = m + i * 30; if(freeAt(x, win)) return ((x % 1440) + 1440) % 1440; } return ((m % 1440) + 1440) % 1440; }
function planFor(){
  const lvl = bd.mins === 10 ? 0 : bd.mins === 20 ? 1 : 2; const win = bdWindows(); const { W, B, work } = win;
  const usePrayer = bd.prayer && !!prayerCfg(); const pt = usePrayer ? prayerOn(todayKey()) : null;
  const afterWork = work ? work[1] : null;
  const base = { quran: W + 20, water: W + 120, breathe: W + 360, exercise: afterWork !== null ? afterWork + 60 : W + 600,
    english: afterWork !== null ? afterWork + 150 : W + 720, family: afterWork !== null ? afterWork + 240 : W + 660, reading: B - 60, sleep: B - 30 };
  const pr = { quran: ['fajr', 10], reading: ['isha', 30], exercise: ['asr', 30], english: ['maghrib', 20], breathe: ['dhuhr', 10], family: ['asr', 15] };
  return bd.goals.map(id => {
    const g = GOALS().find(x => x[0] === id); const amount = g[2][lvl];
    const s = { freq: id === 'family' && work ? 'off' : 'daily', times: 3, days: [], tod: 'any', goal: null, remind: '', remindPrayer: false };
    let linked = false;
    if(pt && pr[id]){ const at = pt[pr[id][0]] + pr[id][1]; if(freeAt(at, win)){ s.tod = 'prayer'; s.prayer = { p: pr[id][0], off: pr[id][1] }; s.remindPrayer = true; linked = true; } }
    if(!linked){ const m = id === 'sleep' || id === 'reading' ? ((base[id] % 1440) + 1440) % 1440 : nextFree(base[id], win); s.remind = hm(m);
      s.tod = id === 'water' ? 'any' : m >= 240 && m < 720 ? 'morning' : m >= 720 && m < 1020 ? 'noon' : 'evening'; }
    if(isPro() && amount > 1) s.goal = { amount, unit: g[3] };
    return { id, s, amount, unit: g[3] };
  });
}
function timeRow(id, val, field, label){
  return `<label class="p4-trow"><span>${label}</span><input type="time" id="${id}" value="${esc(val || '')}" onchange="afaqP4Bd('${field}',this.value)"></label>`;
}
function bdBody(){
  const nightWork = () => { const S = toMin(bd.workStart), En = toMin(bd.workEnd); return S !== null && En !== null && En < S; };
  const steps = [
    () => `<div class="p3-lbl">${L('متى تستيقظ عادةً؟', 'When do you usually wake up?')}</div><div class="p3-chips">${['04:30', '05:30', '06:30', '07:30', '09:00', '13:00', '15:00'].map(t => `<button type="button" class="p3-chip${bd.wake === t ? ' on' : ''}" onclick="afaqP4Bd('wake','${t}')">${fmtHm(t)}</button>`).join('')}</div>
      ${timeRow('p4Wake', bd.wake, 'wake', L('أو حدّد الوقت بنفسك', 'Or set your own time'))}
      <p class="p3-note">${L('إن كنت تعمل ليلًا أو تستيقظ في وقت غير معتاد، فاختر وقتك الحقيقي، وسنرتّب يومك على أساسه.', 'If you work nights or wake at unusual hours, pick your real time and we will plan around it.')}</p>`,
    () => `<div class="p3-lbl">${L('ما طبيعة عملك؟', 'What is your work like?')}</div><div class="p3-chips">${[['fixed', L('دوام ثابت', 'Fixed hours')], ['shifts', L('مناوبات', 'Shifts')], ['none', L('لا أعمل حاليًا', 'Not working')]].map(([v, t]) => `<button type="button" class="p3-chip${bd.work === v ? ' on' : ''}" onclick="afaqP4Bd('work','${v}')">${t}</button>`).join('')}</div>
      ${bd.work !== 'none' ? `<div class="p3-lbl">${bd.work === 'shifts' ? L('ما أوقات مناوبتك المعتادة؟', 'Your usual shift hours?') : L('ما ساعات عملك؟', 'Your working hours?')}</div>
        <div class="p3-chips">${WORK_PRESETS.map(([a, b2]) => `<button type="button" class="p3-chip${bd.workStart === a && bd.workEnd === b2 ? ' on' : ''}" onclick="afaqP4Bd('hours','${a}-${b2}')">${fmtHm(a)} – ${fmtHm(b2)}</button>`).join('')}</div>
        <div class="p4-trows">${timeRow('p4WorkStart', bd.workStart, 'workStart', L('يبدأ العمل', 'Work starts'))}${timeRow('p4WorkEnd', bd.workEnd, 'workEnd', L('ينتهي العمل', 'Work ends'))}</div>
        ${nightWork() ? `<p class="p3-note">${L('عملك يمتد إلى اليوم التالي، ولن نضع أي عادة في أثناء عملك أو نومك.', 'Your work runs past midnight; no habit will land during work or sleep.')}</p>` : ''}
        ${bd.work === 'shifts' ? `<p class="p3-note">${L('بعد الانتهاء يمكنك ضبط نمط مناوباتك (برو)، فتتبع عاداتك أيام عملك وإجازتك تلقائيًا.', 'Afterwards you can set your shift pattern (Pro) and habits follow your work and off days.')}</p>` : ''}` : ''}`,
    () => `<div class="p3-lbl">${L('هل تريد تنظيم يومك حول مواقيت الصلاة؟', 'Organize your day around prayer times?')}</div><div class="p3-chips"><button type="button" class="p3-chip${bd.prayer ? ' on' : ''}" onclick="afaqP4Bd('prayer',1)">${L('نعم', 'Yes')}</button><button type="button" class="p3-chip${!bd.prayer ? ' on' : ''}" onclick="afaqP4Bd('prayer',0)">${L('لا، بأوقات ثابتة', 'No, fixed times')}</button></div>
      ${bd.prayer ? (prayerCfg() ? `<p class="p3-note">${L('مدينتك', 'Your city')}: ${esc((CITIES.find(c => c[0] === prayerCfg().city) || [])[AR() ? 1 : 2] || '')} · <button type="button" class="p3-link" onclick="afaqP4PrayerSetup()">${L('تغيير', 'Change')}</button></p>` : `<div class="p3-chips">${CITIES.slice(0, 15).map(x => `<button type="button" class="p3-chip" onclick="afaqP4Bd('city','${x[0]}')">${AR() ? x[1] : x[2]}</button>`).join('')}</div>`) : ''}
      ${bd.prayer ? `<p class="p3-note">${L('إن وقعت الصلاة في وقت عملك أو نومك، فسنضع العادة في أقرب وقت فراغ.', 'If a prayer falls during your work or sleep, the habit goes to your nearest free time.')}</p>` : ''}`,
    () => `<div class="p3-lbl">${L('ما الذي تريد تحسينه؟ (حتى 5)', 'What do you want to improve? (up to 5)')}</div><div class="p3-chips">${GOALS().map(([id, t]) => `<button type="button" class="p3-chip${bd.goals.includes(id) ? ' on' : ''}" onclick="afaqP4Bd('goal','${id}')">${t}</button>`).join('')}</div>`,
    () => `<div class="p3-lbl">${L('كم دقيقة تستطيع أن تمنح نفسك يوميًا؟', 'How many minutes a day can you give yourself?')}</div><div class="p3-chips">${[10, 20, 40].map(m => `<button type="button" class="p3-chip${bd.mins === m ? ' on' : ''}" onclick="afaqP4Bd('mins',${m})">${m} ${L('دقيقة', 'min')}</button>`).join('')}</div>`,
    () => { const plan = planFor(); const pt = prayerOn(todayKey()); const win = bdWindows();
      return `<div class="p3-lbl">${L('روتينك المقترح', 'Your suggested routine')}</div>
        <p class="p3-note">${L('الاستيقاظ', 'Wake')} ${fmt(win.W)}${win.work ? ' · ' + L('العمل', 'Work') + ' ' + fmt(win.work[0]) + ' – ' + fmt(win.work[1]) : ''} · ${L('النوم', 'Sleep')} ${fmt(win.B)}</p>
        <div class="p4-lite">${plan.map(x => { const when = x.s.tod === 'prayer' && pt ? `${PNAMES()[x.s.prayer.p]} + ${x.s.prayer.off} ${L('د', 'min')} (${fmt(pt[x.s.prayer.p] + x.s.prayer.off)})` : x.s.remind ? fmtHm(x.s.remind) : L('على مدار اليوم', 'Through the day');
        const tp = TPL.find(t => t[0] === x.id);
        return `<div><b>${esc(tp ? (AR() ? tp[1] : tp[2]) : E().label(x.id))}</b><span>${when}${x.amount > 1 ? ' · ' + x.amount + ' ' + esc(x.unit) + (isPro() ? '' : ' (' + L('العدّاد مع برو', 'counter with Pro') + ')') : ''}${x.s.freq === 'off' ? ' · ' + L('أيام الإجازة', 'days off') : ''}</span></div>`; }).join('')}</div>
        ${!isPro() && E().selected().length + plan.filter(x => !E().selected().includes(x.id)).length > 5 ? `<p class="p3-note">${L('النسخة المجانية تتسع لخمس عادات، لذا سنضيف العادات الأولى حتى نصل إلى الحد.', 'Free keeps 5 habits, so we add the first ones up to the limit.')}</p>` : ''}
        <p class="p3-note">${L('يمكنك تعديل أي عادة لاحقًا من لوحة العادات.', 'You can edit any habit later on the habit board.')}</p>`; }
  ];
  const last = steps.length - 1; const canNext = bd.step !== 3 || bd.goals.length > 0;
  const sub = bd.step < last ? L(`سؤال ${bd.step + 1} من ${last}`, `Question ${bd.step + 1} of ${last}`) : L('راجع روتينك قبل حفظه', 'Review before saving');
  return `<h3>${L('ابنِ يومي', 'Build my day')}</h3><p class="sub">${sub}</p>${steps[bd.step]()}
    <div class="btn-row">${bd.step > 0 ? `<button class="btn btn-outline" onclick="afaqP4Bd('back')">${L('رجوع', 'Back')}</button>` : `<button class="btn btn-outline" onclick="afaqCloseTopSheet()">${L('إلغاء', 'Cancel')}</button>`}
    ${bd.step < last ? `<button class="btn btn-primary" ${canNext ? '' : 'disabled'} onclick="afaqP4Bd('next')">${L('التالي', 'Next')}</button>` : `<button class="btn btn-primary" onclick="afaqP4BdApply()">${L('ابنِ روتيني', 'Build my routine')}</button>`}</div>`;
}
window.afaqP4BuildDay = function(){
  const profile=getData(P+'start_profile',{});
  const safeTime=(v,fallback)=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?v:fallback;
  bd = { step: 0, wake:safeTime(profile.wake,'06:30'), work:['shifts','none'].includes(profile.mode)?profile.mode:'fixed', workStart:safeTime(profile.start,'08:00'), workEnd:safeTime(profile.end,'17:00'), prayer: !!prayerCfg(), goals: getData(P+"hz_interests",[]).map(i=>["exercise","reading","breathe","family"][i]).filter(Boolean), mins: 20 }; const sh = window.afaqOpenSheet(`<div id="p4BdBody">${bdBody()}</div>`); sh.classList.add('p3-sheet'); };
window.afaqP4Bd = function(f, v){
  if(!bd) return;
  if(f === 'next') bd.step = Math.min(5, bd.step + 1); else if(f === 'back') bd.step = Math.max(0, bd.step - 1);
  else if(f === 'goal'){ const i = bd.goals.indexOf(v); if(i >= 0) bd.goals.splice(i, 1); else if(bd.goals.length < 5) bd.goals.push(v); }
  else if(f === 'prayer') bd.prayer = !!v;
  else if(f === 'city'){ const ct = CITIES.find(x => x[0] === v); if(ct) setData(K4.PRAYER, { city: v, lat: ct[3], lng: ct[4], method: ct[5], asr: 1 }); }
  else if(f === 'hours'){ const [a, b2] = String(v).split('-'); if(toMin(a) !== null && toMin(b2) !== null){ bd.workStart = a; bd.workEnd = b2; } }
  else if(f === 'wake' || f === 'workStart' || f === 'workEnd'){ if(toMin(v) !== null) bd[f] = hm(toMin(v)); }
  else if(f === 'work' || f === 'mins') bd[f] = v;
  haptic('tap'); const b = document.getElementById('p4BdBody'); if(b) b.innerHTML = bdBody();
};
window.afaqP4BdApply = function(){
  const plan = planFor(); let sel = E().selected().slice(); let added = 0, skipped = 0;
  plan.forEach(x => { if(!sel.includes(x.id)){ if(!isPro() && sel.length >= 5){ skipped++; return; } sel.push(x.id); added++; } E().setSched(x.id, x.s); });
  setData(K.HABITS_SEL, sel); setData(K4.BUILT, todayKey()); E().bust();
  afaqCloseTopSheet(); haptic('success'); if(window.afaqConfetti) window.afaqConfetti(80);
  showToast(L(`أصبح روتينك جاهزًا ✓ ${added} عادات جديدة${skipped ? '، و' + skipped + ' تنتظر برو' : ''}`, `Routine ready ✓ ${added} new habits${skipped ? ', ' + skipped + ' waiting for Pro' : ''}`));
  if(plan.some(x=>x.s.remind||x.s.remindPrayer))window.AfaqAndroid?.requestNotificationPermission?.();
  const shifts = bd.work === 'shifts'; bd = null; refresh(); syncAlarms();
  if(shifts) setTimeout(() => isPro() ? afaqP4ShiftSetup() : showToast(L('جدول المناوبات متاح من الإعدادات مع برو', 'Shift rotation is in settings with Pro')), 600);
};

/* ---------- weekly report: حصاد أسبوعك ---------- */
function weekStats(ws){
  let d = 0, m = 0, part = 0; const per = {};
  E().selected().forEach(id => { per[id] = { d: 0, m: 0 }; for(let i = 0; i < 7; i++){ const k = addK(ws, i); const st = E().status(id, k); if(st === 'done'){ d++; per[id].d++; if(E().isPartial(id, k)) part++; } else if(st === 'missed'){ m++; per[id].m++; } } });
  return { d, m, part, pct: d + m ? Math.round(d / (d + m) * 100) : null, per };
}
function addK(k, n){ const [y, mo, dd] = k.split('-').map(Number); const x = new Date(y, mo - 1, dd + n, 12); return kOf(x); }
function report(){
  const ws = addK(E().weekStart(todayKey()), -7); const cur = weekStats(ws), prev = weekStats(addK(ws, -7));
  const rated = Object.entries(cur.per).filter(([, v]) => v.d + v.m >= 2).map(([id, v]) => [id, Math.round(v.d / (v.d + v.m) * 100)]).sort((a, b) => b[1] - a[1]);
  const wd = Array.from({ length: 7 }, () => [0, 0]); const times = getData(E().KM.TIMES, {}); const buckets = { fajr: 0, morning: 0, noon: 0, evening: 0, night: 0 }; let samples = 0;
  let wk = [0, 0], of = [0, 0];
  for(let i = 1; i <= 28; i++){ const k = dateKeyOffset(i); const dow = new Date(k + 'T12:00').getDay(); const work = E().isWork(k);
    E().selected().forEach(id => { const st = E().status(id, k); if(st === 'rest') return; const ok = st === 'done' ? 1 : 0; wd[dow][0] += ok; wd[dow][1]++; (work ? wk : of)[0] += ok; (work ? wk : of)[1]++;
      const t = times[id] && times[id][k]; if(ok && t){ const h = Number(t.slice(0, 2)); samples++; buckets[h >= 4 && h < 8 ? 'fajr' : h < 12 && h >= 8 ? 'morning' : h >= 12 && h < 16 ? 'noon' : h >= 16 && h < 22 ? 'evening' : 'night']++; } }); }
  const bestDay = wd.map((x, i) => [x[1] ? x[0] / x[1] : -1, i]).sort((a, b) => b[0] - a[0])[0];
  const bucketName = { fajr: L('بعد الفجر', 'Early morning'), morning: L('الصباح', 'Morning'), noon: L('الظهر', 'Afternoon'), evening: L('المساء', 'Evening'), night: L('الليل', 'Night') };
  const bestB = samples >= 5 ? Object.entries(buckets).sort((a, b) => b[1] - a[1])[0][0] : null;
  return { ws, cur, prev, best: rated[0], worst: rated.length > 1 ? rated[rated.length - 1] : null, bestDay: bestDay && bestDay[0] >= 0 ? new Date(2024, 0, 7 + bestDay[1], 12).toLocaleDateString(AR() ? 'ar-EG-u-nu-latn' : 'en-US', { weekday: 'long' }) : null,
    bestTime: bestB ? bucketName[bestB] : null, work: wk[1] ? Math.round(wk[0] / wk[1] * 100) : null, off: of[1] ? Math.round(of[0] / of[1] * 100) : null, tip: (E().coach().tip || {}).text || '' };
}
window.afaqP4Report = function(){
  const r = report(); const pro = isPro(); setData(K4.REPORT, r.ws);
  if(!r.cur.d&&!r.cur.m){
    window.afaqOpenSheet(`<div class="p4-report"><h3>${L('حصاد أسبوعك','Your weekly review')}</h3><p>${L('سجّل إنجازاتك هذا الأسبوع ليظهر ملخّصك في بداية الأسبوع المقبل.','Log habits this week to unlock your summary next week.')}</p><button class="btn btn-primary" onclick="afaqCloseTopSheet();goTab('home')">${L('العودة إلى خطتي','Back to my plan')}</button></div>`);
    return;
  }
  const delta = r.cur.pct !== null && r.prev.pct !== null ? r.cur.pct - r.prev.pct : null;
  const line = (ic2, t, v) => `<div class="p4-rline"><span>${ic2} ${t}</span><b>${v}</b></div>`;
  const suggestion=pro?E().coach().tip:null;
  const deep = `${r.worst ? line('📉', L('العادة الأكثر تعثرًا', 'Hardest habit'), esc(E().label(r.worst[0])) + ' · ' + r.worst[1] + '%') : ''}
    ${r.bestDay ? line('📅', L('أقوى يوم لك', 'Your strongest day'), esc(r.bestDay)) : ''}
    ${r.bestTime ? line('🕐', L('أفضل وقت للإنجاز', 'Your best time'), esc(r.bestTime)) : ''}
    ${r.work !== null ? line('💼', L('التزامك في أيام الدوام', 'On work days'), r.work + '%') : ''}${r.off !== null ? line('🌴', L('التزامك في أيام الإجازة', 'On days off'), r.off + '%') : ''}
    ${r.cur.part ? line('🌿', L('إنجازات مخففة', 'Light wins'), r.cur.part) : ''}
    ${r.tip ? `<div class="p4-rtip"><small>${L('اقتراح الأسبوع القادم', 'Next week')}</small><p>${esc(r.tip)}</p>${suggestion&&suggestion.kind!=='grow'?`<button class="btn btn-primary" onclick="afaqCloseTopSheet();afaqP3ApplyTip()">${L('تطبيق الاقتراح','Apply suggestion')}</button>`:''}</div>` : ''}`;
  window.__p4ShareReport = function(){ const t = `${L('حصاد أسبوعي في آفاق 🌱', 'My week in Afaq 🌱')}\n${L('أنجزت', 'Done')} ${r.cur.d} ${L('من', 'of')} ${r.cur.d + r.cur.m} · ${r.cur.pct === null ? '—' : r.cur.pct + '%'}${r.best ? '\n🏆 ' + E().label(r.best[0]) : ''}${r.bestDay ? '\n📅 ' + r.bestDay : ''}\n${L('تطبيق آفاق | تطوير الحياة', 'Afaq | Life Development')}`; if(has('shareText')) bridge().shareText(t); };
  const sh = window.afaqOpenSheet(`<div class="p4-report"><h3>${L('حصاد أسبوعك 🌱', 'Your week\'s harvest 🌱')}</h3>
    <div class="p4-rhead"><b>${r.cur.pct === null ? '—' : r.cur.pct + '%'}</b><span>${L(`أنجزت ${r.cur.d} من ${r.cur.d + r.cur.m}`, `${r.cur.d} of ${r.cur.d + r.cur.m} done`)}${delta === null ? '' : ' · ' + (delta >= 0 ? '▲ ' : '▼ ') + Math.abs(delta) + L(' مقارنة بالأسبوع السابق', ' vs before')}</span></div>
    ${r.best ? line('🏆', L('أقوى عادة', 'Strongest habit'), esc(E().label(r.best[0])) + ' · ' + r.best[1] + '%') : ''}
    ${pro ? deep + `<div class="btn-row"><button class="btn btn-primary" onclick="__p4ShareReport()">${L('شارك حصادك', 'Share')}</button></div>` : `<div class="p3-locked"><div class="p3-blurwrap" aria-hidden="true">${deep || line('📅', L('أقوى يوم لك', 'Your strongest day'), '—')}</div><div class="p3-lockcta" style="inset:10px 0 auto"><b>${L('بقية حصادك مع برو', 'The rest is in Pro')}</b><p>${L('أقوى يوم، وأفضل وقت، والدوام مقابل الإجازة، واقتراح الأسبوع القادم.', 'Best day, best time, work vs days off, and next week\'s tip.')}</p><button class="btn btn-primary" onclick="afaqCloseTopSheet(); afaqOpenPaywall('report')">${L('افتح مع برو', 'Unlock with Pro')}</button></div></div>`}</div>`);
  sh.classList.add('p3-sheet'); refresh();
};

/* ---------- more programs (original content) ---------- */
try{ (window.AFAQ_CHALLENGES || []).push(
  { id: 'comeback7', days: 7, free: true, ar: ['العودة بعد الانقطاع', 'عودتك أهم من كمالك. سبعة أيام تعيدك إلى المسار بهدوء.'], en: ['Coming back', 'Returning matters more than being perfect. Seven gentle days.'],
    steps: [['اختر عادة واحدة كانت تريحك، وأدّها اليوم بأصغر صورة.', 'Pick one habit that used to help you and do its smallest form today.'], ['اكتب جملة: لماذا توقفت؟ دون لوم.', 'Write one line: why did you stop? No blame.'], ['اربطها بوقت ثابت، كأن تكون بعد صلاة أو بعد القهوة.', 'Tie it to a fixed moment, like after a prayer or coffee.'], ['جهّز ما تحتاجه من الليلة السابقة.', 'Prepare what you need the night before.'], ['إن لم تستطع، فأدِّ نصف الخطوة، فالنصف يُحتسب.', 'If you can\'t, do half. Half counts.'], ['أضف عادة ثانية صغيرة جدًا.', 'Add a second, very small habit.'], ['راجع أسبوعك واحتفل بعودتك.', 'Look back at your week and celebrate coming back.']] },
  { id: 'procrast21', days: 21, ar: ['وداعًا للتسويف', 'خطوة الدقيقتين، وتقسيم المهام، والبدء دون انتظار الكمال.'], en: ['Beat procrastination', 'The two-minute start, breaking tasks down, starting imperfectly.'],
    weeks: [['أسبوع البداية الصغيرة', 'Tiny starts'], ['أسبوع التقسيم', 'Breaking it down'], ['أسبوع الإنجاز', 'Getting it done']],
    steps: [['اختر مهمة مؤجلة واعمل عليها دقيقتين فقط.', 'Pick a postponed task and work on it for just two minutes.'], ['قسّم مهمة كبيرة إلى 3 خطوات صغيرة.', 'Split one big task into 3 small steps.'], ['أوقف الإشعارات 25 دقيقة واعمل.', 'Silence notifications for 25 minutes and work.'], ['أنجز أصعب مهمة أول الصباح.', 'Do the hardest task first thing.'], ['أنهِ شيئًا بنسبة 80% وسلّمه.', 'Finish something to 80% and hand it in.'], ['أخبر أحدًا بما ستنجزه اليوم.', 'Tell someone what you\'ll finish today.'], ['اكتب 3 مهام للغد قبل أن تنام.', 'Write 3 tasks for tomorrow before bed.']] },
  { id: 'ramadan21', days: 21, ar: ['الاستعداد لرمضان', 'جهّز نومك وطعامك وِردك قبل الشهر بثلاثة أسابيع.'], en: ['Getting ready for Ramadan', 'Prepare sleep, food and Quran reading three weeks ahead.'],
    weeks: [['أسبوع النوم', 'Sleep'], ['أسبوع الورد', 'Quran'], ['أسبوع النية', 'Intention']],
    steps: [['قدّم نومك ربع ساعة الليلة.', 'Go to bed 15 minutes earlier tonight.'], ['اقرأ صفحتين من القرآن بعد الفجر.', 'Read two pages of Quran after Fajr.'], ['خفّف القهوة كوبًا واحدًا.', 'Cut one cup of coffee.'], ['اكتب خطة ختمتك: كم صفحة في اليوم؟', 'Plan your khatma: how many pages a day?'], ['جرّب صيام يوم إن استطعت.', 'Try fasting one day if you can.'], ['خفّف السكر في وجبة واحدة.', 'Cut sugar from one meal.'], ['اكتب نيّتك لرمضان في جملة.', 'Write your Ramadan intention in one line.']] }
); }catch(e){}

/* ---------- settings: your routine ---------- */
function routineCard(){
  const c = prayerCfg(); const sh = getData(K4.SHIFT, null); const pro = isPro(); const de = Number(getData(K4.DAYEND, 0)) || 0;
  const row = (t, v, act, lock) => `<button type="button" class="p4-srow" onclick="${act}"><span><b>${t}</b><small>${v}</small></span>${lock && !pro ? '<b class="pro-badge">' + L('برو', 'Pro') + '</b>' : '<span class="chev">‹</span>'}</button>`;
  return `<h3>${ic('calendar')} <span>${L('روتينك', 'Your routine')}</span></h3>
    ${row(L('ابنِ يومي', 'Build my day'), L('روتين جاهز من 5 أسئلة', 'A ready routine from 5 questions'), 'afaqP4BuildDay()')}
    ${row(L('مواقيت الصلاة', 'Prayer times'), c ? esc((CITIES.find(x => x[0] === c.city) || [])[AR() ? 1 : 2] || '') + ' · ' + esc(METHOD_NAMES()[c.method] || '') : L('اختر مدينتك', 'Pick your city'), 'afaqP4PrayerSetup()')}
    ${row(L('جدول المناوبات', 'Shift rotation'), sh && pro ? L(`نمط ${sh.pattern.length} أيام`, `${sh.pattern.length}-day pattern`) + (de ? ' · ' + L(`ينتهي يومك ${de} فجرًا`, `day ends ${de} AM`) : '') : L('4×4، صباحي وليلي، 12/36، أو نمطك الخاص', '4×4, day/night, 12/36, or your own'), 'afaqP4ShiftSetup()', true)}
    ${row(L('حصاد الأسبوع', 'Weekly harvest'), L('تقرير أسبوعك الماضي', 'Last week\'s report'), 'afaqP4Report()')}`;
}
function enhanceSettings(){
  const scr = document.getElementById('screen-settings'); if(!scr) return;
  let card = document.getElementById('p4RoutineCard');
  if(!card){ card = document.createElement('div'); card.id = 'p4RoutineCard'; card.className = 'card'; const anchor = document.getElementById('p3ThemeCard') || document.getElementById('proCard'); if(anchor) anchor.after(card); else scr.appendChild(card); }
  card.innerHTML = routineCard();
}

/* ---------- home extras ---------- */
function homeExtras(scr){
  const today2 = scr.querySelector('.v2-today');
  if(today2 && !document.getElementById('p4Modes')){ today2.insertAdjacentHTML('afterend', `<div class="card p4-modecard" id="p4ModeCard">${modesBar()}
    <div class="p4-quick"><button type="button" onclick="afaqP4Rescue()">😮‍💨 ${L('أتعبني اليوم', 'Rough day')}</button><button type="button" onclick="afaqP4Report()">🌱 ${L('حصاد الأسبوع', 'Weekly harvest')}</button></div></div>`); }
  const lastWs = addK(E().weekStart(todayKey()), -7); const seen = getData(K4.REPORT, '');
  if(seen !== lastWs && !document.getElementById('p4ReportCard')){ const st = weekStats(lastWs); if(st.d + st.m >= 5){ const mc = document.getElementById('p4ModeCard');
    if(mc) mc.insertAdjacentHTML('afterend', `<div class="card p4-reportcard" id="p4ReportCard" onclick="afaqP4Report()"><b>${L('حصاد أسبوعك جاهز 🌱', 'Your weekly harvest is ready 🌱')}</b><span>${st.pct}% · ${L(`أنجزت ${st.d} من ${st.d + st.m}`, `${st.d} of ${st.d + st.m} done`)}</span></div>`); } }
  if(!getData(K4.BUILT, '') && E().selected().length <= 2 && !document.getElementById('p4BuildCard')){
    const sec = scr.querySelector('.v2-section-title');
    if(sec) sec.insertAdjacentHTML('beforebegin', `<div class="card p4-buildcard" id="p4BuildCard"><b>${L('ابنِ يومك في دقيقة', 'Build my day in a minute')}</b><p>${L('5 أسئلة عن استيقاظك وعملك والصلاة، ونجهّز لك روتينًا يناسبك.', '5 questions on your wake time, work and prayers, and we set up a routine that fits.')}</p><button class="btn btn-primary" onclick="afaqP4BuildDay()">${L('لنبدأ', 'Let\'s start')}</button></div>`);
  }
}

/* ---------- paywall wording ---------- */
window.AFAQ_P4 = { PT, prayerOn, prayerToday: () => prayerOn(todayKey()), prayerName: p => PNAMES()[p], fmt, homeExtras, syncAlarms, report, planFor: () => planFor(), setMode, rescuesLeft, CITIES,
  paywallHead: src => src === 'habits' ? [L('طموحك أكبر من خمس عادات 🌱', 'Your ambition is bigger than five habits 🌱'), L('واصل بناء روتينك بلا حدود، مع مدربك وتقاريرك.', 'Keep building without limits, with your coach and reports.')]
    : src === 'rescue' ? [L('أيامك الصعبة لا تقطع سلسلتك', 'Hard days won\'t break your streak'), L('إنقاذ اليوم بلا حدود، وأهداف مختلفة لكل نوع يوم.', 'Unlimited rough-day rescues, and targets per day type.')]
    : src === 'shifts' || src === 'modes' ? [L('روتين يتبع دوامك', 'A routine that follows your shifts'), L('مناوبات، ويوم متعب، وسفر، وينتهي يومك في الساعة التي تختارها.', 'Shift patterns, tired and travel days, and your own end-of-day hour.')]
    : src === 'prayer' ? [L('عاداتك حول صلاتك', 'Your habits around your prayers'), L('اربط كل عاداتك بمواقيت الصلاة، وتتحرك التذكيرات معها طوال السنة.', 'Link all your habits to prayer times, with reminders that move all year.')]
    : null };
function refresh(){ if(E()) E().refreshAll(); if(document.getElementById('p4RoutineCard')) enhanceSettings(); }

/* ---------- custom habit at the free limit: keep what they wrote ---------- */
if(typeof window.addCustomHabit === 'function'){
  const _add = window.addCustomHabit;
  window.addCustomHabit = addCustomHabit = function(){
    const before = (getData(K.CUSTOM_HABITS, []) || []).length; _add();
    const list = getData(K.CUSTOM_HABITS, []) || []; if(list.length <= before) return;
    const id = list[list.length - 1].id; const sel = E().selected().slice(); if(sel.includes(id)) return;
    if(isPro()){ sel.push(id); setData(K.HABITS_SEL, sel); E().bust(); return; }
    setTimeout(() => { showToast(L('حُفظت عادتك ✓ وهي تنتظرك في القائمة حتى يتوفر لها مكان في اللوحة', 'Your habit is saved ✓ and waits in your list until there is room on the board')); paywall('habits'); }, 400);
  };
}

/* ---------- tips library: 14 topics + general, no repeats ---------- */
window.afaqLoadTips=function(){
  const T = window.AFAQ_TIPS;
  if(T && typeof TIPS_VAULT !== 'undefined'){
    const map = { 'إنتاجية': 'productivity', 'صحة': 'health', 'وعي': 'mind', 'Productivity': 'productivity', 'Health': 'health', 'Mindset': 'mind' };
    ['ar', 'en'].forEach(lang => {
      const v = TIPS_VAULT[lang]; if(!v) return; const li = lang === 'ar' ? 1 : 2;
      const name = id => { const c = T.cats.find(x => x[0] === id); return c ? c[li] : id; };
      const old = (v.items || []).map(it => ({ cat: name(map[it.cat] || 'mind'), text: it.text }));
      const seen = {}; const items = [];
      old.concat(T.items.map(it => ({ cat: name(it[0]), text: it[li] }))).forEach(it => { if(!seen[it.text]){ seen[it.text] = 1; items.push(it); } });
      const general = lang === 'ar' ? 'منوّعة' : 'Mixed';
      ((window.AFAQ_CONTENT || {})[lang === 'ar' ? 'AR_DAILY_TIPS' : 'EN_DAILY_TIPS'] || []).forEach(t => { if(!seen[t]){ seen[t] = 1; items.push({ cat: general, text: t }); } });
      v.cats = T.cats.map(c => c[li]).concat([general]); v.items = items;
    });
  }
};
/* new tip: never show a tip again until the whole library has been seen */
if(typeof pickRandom === 'function'){
  const _pick = pickRandom;
  window.pickRandom = pickRandom = function(arr, exclude){
    const isTips = typeof AR_DAILY_TIPS !== 'undefined' && (arr === AR_DAILY_TIPS || arr === EN_DAILY_TIPS);
    if(!isTips || !arr || arr.length < 3) return _pick(arr, exclude);
    const key = P + 'tips_seen_' + (arr === AR_DAILY_TIPS ? 'ar' : 'en');
    let seenList = getData(key, []); if(!Array.isArray(seenList)) seenList = [];
    let left = []; const seenSet = new Set(seenList);
    for(let i = 0; i < arr.length; i++) if(!seenSet.has(i) && arr[i] !== exclude) left.push(i);
    if(!left.length){ seenList = []; left = arr.map((_, i) => i).filter(i => arr[i] !== exclude); }
    const idx = left[Math.floor(Math.random() * left.length)]; seenList.push(idx);
    setData(key, seenList.slice(-Math.max(1, arr.length - 1)));
    return arr[idx];
  };
}

/* ---------- reading list (titles, authors, our own summaries, no links) ---------- */
let pickCat = '';
function picksHtml(){
  const lang = currentLibraryLang === 'en' ? 'en' : 'ar'; const list = (window.AFAQ_BOOKS || {})[lang] || [];
  const cats = [...new Set(list.map(b => b[2]))]; const all = L('الكل', 'All');
  const mine = (getData(K.BOOKS, []) || []).map(b => (b.title || '').trim());
  const shown = list.filter(b => !pickCat || b[2] === pickCat);
  return `<div class="library-note">${L(`${list.length} كتابًا مقترحًا بعناوينها ومؤلفيها وملخص قصير كتبناه بأنفسنا. لا نوفّر نصوص هذه الكتب، ويمكنك إضافة أي كتاب إلى متابعة قراءتك.`, `${list.length} suggested books with title, author and a short summary we wrote ourselves. We don't provide the books' text; add any of them to your reading tracker.`)}</div>
    <div class="tip-filter-row p4-pickcats"><button class="btn-chip${!pickCat ? ' active' : ''}" onclick="afaqP4PickCat('')">${all}</button>${cats.map(c => `<button class="btn-chip${pickCat === c ? ' active' : ''}" onclick="afaqP4PickCat('${esc(c).replace(/'/g, '&#39;')}')">${esc(c)}</button>`).join('')}</div>
    ${shown.map(b => { const i = list.indexOf(b); const added = mine.includes(b[0].trim());
      return `<div class="library-card"><h3>${ic('book-open', 'icon-sm')} ${esc(b[0])}</h3><div class="meta"><span class="library-pill">${esc(b[1])}</span><span class="library-pill">${esc(b[2])}</span></div><p>${esc(b[3])}</p>
      <div class="library-actions"><button class="btn ${added ? 'btn-outline' : 'btn-primary'}" ${added ? 'disabled' : ''} onclick="afaqP4AddPick('${lang}',${i})">${added ? L('في قائمة قراءتك ✓', 'In your reading list ✓') : L('أضفه إلى قراءتي', 'Add to my reading')}</button></div></div>`; }).join('')}`;
}
window.afaqP4PickCat = function(c){ pickCat = c; const el = document.getElementById('libraryList'); if(el) el.innerHTML = picksHtml(); };
window.afaqP4AddPick = function(lang, i){
  const b = ((window.AFAQ_BOOKS || {})[lang] || [])[i]; if(!b) return;
  const list = getData(K.BOOKS, []) || []; if(list.some(x => (x.title || '').trim() === b[0].trim())) return;
  list.push({ title: b[0], author: b[1], status: 'reading', rating: 0 }); setData(K.BOOKS, list);
  haptic('success'); showToast(L('أُضيف إلى قائمة قراءتك ✓', 'Added to your reading list ✓'));
  const el = document.getElementById('libraryList'); if(el) el.innerHTML = picksHtml();
};
function ensurePicksTab(){
  const audio = document.getElementById('libraryAudioTab'); if(!audio || document.getElementById('libraryPicksTab')) return;
  audio.insertAdjacentHTML('afterend', `<button class="btn-chip" id="libraryPicksTab" onclick="renderLibrary('picks')"></button>`);
}
if(typeof renderLibrary === 'function'){
  const _rl = renderLibrary;
  window.renderLibrary = renderLibrary = function(type){
    ensurePicksTab();
    const tab = document.getElementById('libraryPicksTab'); if(tab) tab.textContent = L('قائمة قراءة مقترحة', 'Reading list');
    if(type !== 'picks'){ _rl(type); if(tab) tab.classList.remove('active'); return; }
    _rl('books'); currentLibraryType = 'picks';
    document.getElementById('libraryBooksTab')?.classList.remove('active'); if(tab) tab.classList.add('active');
    const el = document.getElementById('libraryList'); if(el) el.innerHTML = picksHtml();
  };
}

/* ---------- boot ---------- */
const _go = window.go;
window.go = go = function(name){ _go(name); if(name === 'settings') enhanceSettings(); };
const _goTab = window.goTab;
window.goTab = goTab = function(tab){ _goTab(tab); if(tab === 'settings') enhanceSettings(); };
const _save = window.afaqP3SaveSched;
window.afaqP3SaveSched = function(){ _save(); syncAlarms(); window.afaqRefreshDates?.(); };
const _tap = window.afaqP3Tap;
window.afaqP3Tap = function(id, el){ _tap(id, el); syncAlarms(); };
const _onPro = window.afaqOnProState;
window.afaqOnProState = function(s){ _onPro(s); syncAlarms(); if(document.getElementById('p4RoutineCard')) enhanceSettings(); };
function boot(){ syncAlarms(); document.addEventListener('visibilitychange', () => { if(!document.hidden) syncAlarms(); }); }
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 60)); else setTimeout(boot, 60);
})();
