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
  ['istanbul', 'إسطنبول', 'Istanbul', 41.0082, 28.9784, 'turkey']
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
  window.__p4PrayerDone = function(){ afaqCloseTopSheet(); syncAlarms(); refresh(); showToast(L('انحفظت مواقيت الصلاة ✓', 'Prayer times saved ✓')); };
  function renderPrayerSheet(){
    const b = document.getElementById('p4PrayerBody'); if(!b) return; const cfg = prayerCfg(); const t = cfg ? prayerOn(todayKey()) : null;
    b.innerHTML = `<h3>${L('مواقيت الصلاة', 'Prayer times')}</h3><p class="sub">${L('تنحسب على جوالك بدون إنترنت ولا إذن موقع. اختر مدينتك وطريقة الحساب المعتمدة عندك.', 'Calculated on your phone, with no internet or location permission. Pick your city and local method.')}</p>
      <div class="p3-lbl">${L('المدينة', 'City')}</div><div class="p3-chips">${CITIES.map(x => `<button type="button" class="p3-chip${cfg && cfg.city === x[0] ? ' on' : ''}" aria-pressed="${!!(cfg && cfg.city === x[0])}" onclick="__p4City('${x[0]}')">${AR() ? x[1] : x[2]}</button>`).join('')}</div>
      ${cfg ? `<div class="p3-lbl">${L('طريقة الحساب', 'Method')}</div><div class="p3-chips">${Object.keys(MN).map(m => `<button type="button" class="p3-chip${cfg.method === m ? ' on' : ''}" onclick="__p4Method('${m}')">${MN[m]}</button>`).join('')}</div>
      <div class="p3-lbl">${L('العصر', 'Asr')}</div><div class="p3-chips"><button type="button" class="p3-chip${cfg.asr !== 2 ? ' on' : ''}" onclick="__p4Asr(1)">${L('الجمهور', 'Standard')}</button><button type="button" class="p3-chip${cfg.asr === 2 ? ' on' : ''}" onclick="__p4Asr(2)">${L('الحنفي', 'Hanafi')}</button></div>
      <div class="p4-ptimes">${['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(p => `<div><small>${PNAMES()[p]}</small><b>${fmt(t[p])}</b></div>`).join('')}</div>
      <p class="p3-note">${L('إذا فرقت دقيقة أو دقيقتين عن مسجدك، هذا طبيعي حسب طريقة الحساب.', 'A minute or two off from your mosque is normal, depending on the method.')}</p>` : ''}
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
  if(mode === 'travel' && !isPro()){ paywall('modes'); return; }
  setMode(t, mode); haptic('tap'); refresh(); syncAlarms();
};
function modesBar(){
  const t = todayKey(), cur = modeOf(t), pro = isPro();
  return `<div class="p4-modes" id="p4Modes" role="group" aria-label="${L('نوع يومك', 'Your day type')}"><span class="p4-modes-l">${L('يومك اليوم', 'Today is')}</span>
    ${MODE_LIST().map(([k, t2, proOnly]) => `<button type="button" class="p4-mode${cur === k ? ' on' : ''}" aria-pressed="${cur === k}" onclick="afaqP4Mode('${k}')">${t2}${proOnly && !pro && k === 'travel' ? ' 🔒' : ''}</button>`).join('')}
    ${cur === 'excused' ? `<button type="button" class="p4-mode on" onclick="afaqP4Unexcuse()">${L('عذر', 'Excused')} ×</button>` : ''}</div>
    ${cur === 'tired' ? `<p class="p4-modenote">${L('يوم مخفف: عاداتك صارت بنسخة أصغر، وتنحسب لك بدون ما تنكسر السلسلة.', 'Light day: your habits are smaller today and still keep your streak.')}</p>` : ''}
    ${cur === 'excused' ? `<p class="p4-modenote">${L('عذر اليوم: ولا عادة مطلوبة، وسلاسلك محفوظة. الله يعطيك العافية.', 'Excused today: nothing is due and your streaks are safe.')}</p>` : ''}`;
}
window.afaqP4Unexcuse = function(){ const t = todayKey(); const m = getData(K4.MODE, {}); delete m[t]; setData(K4.MODE, m); E().bust(); refresh(); syncAlarms(); };

/* ---------- rescue my day + excused day ---------- */
function liteText(id){
  const g = (() => { const s = E().sched(id); return s.goal && s.goal.amount > 1 ? s.goal : null; })();
  const s = E().sched(id); const mt = s.modes && s.modes.tired;
  if(mt && mt.skip) return L('تتخطاها اليوم', 'Skipped today');
  if(g && isPro()){ const a = mt && mt.amount ? mt.amount : Math.max(1, Math.round(g.amount / 4)); return `${a} ${esc(g.unit)} ${L('بدل', 'instead of')} ${g.amount}`; }
  return L('أصغر نسخة: دقيقتين تكفي', 'Tiniest version: two minutes');
}
function openRescue(){
  const t = todayKey(); const due = E().selected().filter(id => E().isDue(id, t) && !E().doneOn(id, t)); const left = rescuesLeft();
  window.__p4RescueGo = function(){
    if(!isPro()){ const u = getData(K4.RESCUE, {}); if((u[monthKey()] || 0) >= FREE_RESCUES){ afaqCloseTopSheet(); paywall('rescue'); return; } u[monthKey()] = (u[monthKey()] || 0) + 1; setData(K4.RESCUE, u); }
    setMode(t, 'tired'); afaqCloseTopSheet(); haptic('success'); showToast(L('خففنا يومك ✓ أي خطوة صغيرة تنحسب', 'Day lightened ✓ any small step counts')); refresh(); syncAlarms();
  };
  window.__p4Excuse = function(){ setMode(t, 'excused'); afaqCloseTopSheet(); haptic('tap'); showToast(L('سجّلنا عذر اليوم. سلاسلك بأمان.', 'Excused today. Your streaks are safe.')); refresh(); syncAlarms(); };
  const sh = window.afaqOpenSheet(`<h3>${L('اليوم متعبك؟', 'Rough day?')}</h3>
    <p class="sub">${L('خلّينا نخفف عاداتك اليوم بدل ما تتركها. الإنجاز المخفف ينحسب لسلسلتك، وينعلّم "مخفف" بالتقارير.', 'Let\'s shrink today\'s habits instead of dropping them. Light wins keep your streak and show as "light" in reports.')}</p>
    ${due.length ? `<div class="p4-lite">${due.map(id => `<div><b>${esc(E().label(id))}</b><span>${liteText(id)}</span></div>`).join('')}</div>` : `<p class="p3-note">${L('ما باقي عادات لليوم.', 'Nothing left for today.')}</p>`}
    <div class="btn-row"><button class="btn btn-primary" onclick="__p4RescueGo()">${L('خففها كلها', 'Lighten them all')}</button></div>
    <p class="p3-note" style="text-align:center">${isPro() ? '' : left > 0 ? L(`باقي لك ${left} من ${FREE_RESCUES} هالشهر بالمجاني، وبلا حد مع برو.`, `${left} of ${FREE_RESCUES} left this month on free; unlimited with Pro.`) : L('خلصت مرات هالشهر بالمجاني. بلا حد مع برو.', 'Free uses are done this month. Unlimited with Pro.')}</p>
    <button type="button" class="p3-lockrow" onclick="__p4Excuse()">${L('مريض أو عندك ظرف؟ سجّل "عذر اليوم": ولا عادة مطلوبة وسلاسلك محفوظة. مجاني دائمًا.', 'Sick or something came up? Mark today excused: nothing due, streaks safe. Always free.')}</button>`);
  sh.classList.add('p3-sheet');
}
window.afaqP4Rescue = openRescue;

/* ---------- shift rotations (Pro) ---------- */
const PRESETS = () => [
  ['4x4', L('4 دوام و4 إجازة', '4 on, 4 off'), ['work', 'work', 'work', 'work', 'off', 'off', 'off', 'off']],
  ['2d2n4', L('2 صباحي، 2 ليلي، 4 إجازة', '2 days, 2 nights, 4 off'), ['day', 'day', 'night', 'night', 'off', 'off', 'off', 'off']],
  ['12x36', L('12 ساعة دوام و36 راحة', '12 on, 36 off'), ['work', 'off']],
  ['7x7', L('7 دوام و7 إجازة', '7 on, 7 off'), ['work', 'work', 'work', 'work', 'work', 'work', 'work', 'off', 'off', 'off', 'off', 'off', 'off', 'off']],
  ['5x2', L('5 دوام ويومين إجازة', '5 on, 2 off'), ['work', 'work', 'work', 'work', 'work', 'off', 'off']],
  ['3x3', L('3 دوام و3 إجازة', '3 on, 3 off'), ['work', 'work', 'work', 'off', 'off', 'off']]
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
    return `<div class="p4-cal ${kind}"><small>${new Date(k + 'T12:00').toLocaleDateString(AR() ? 'ar-EG' : 'en-US', { weekday: 'short' })}</small><b>${Number(k.slice(8))}</b><span>${KT[kind]}</span></div>`; }).join('');
  b.innerHTML = `<h3>${L('جدول المناوبات', 'Shift rotation')}</h3><p class="sub">${L('اختر نمطك، والتطبيق يعرف كل يوم إذا دوام أو إجازة. تقدر تغيّر أي يوم بلمسة من الرئيسية.', 'Pick your pattern and Afaq knows each day. You can still change any single day from home.')}</p>
    <div class="p3-chips">${PRESETS().map(([id, t, pat]) => `<button type="button" class="p3-chip${shiftDraft.preset === id ? ' on' : ''}" onclick="afaqP4ShiftPreset('${id}')">${t}</button>`).join('')}<button type="button" class="p3-chip${shiftDraft.preset === 'custom' ? ' on' : ''}" onclick="afaqP4ShiftPreset('custom')">${L('نمط خاص', 'Custom')}</button></div>
    ${shiftDraft.preset === 'custom' ? `<div class="p3-lbl">${L('اضغط على اليوم لتغيّره، وأضف أو احذف أيام', 'Tap a day to change it; add or remove days')}</div><div class="p4-pattern">${shiftDraft.pattern.map((k, i) => `<button type="button" class="p4-cal ${k}" onclick="afaqP4ShiftCycle(${i})"><b>${i + 1}</b><span>${KT[k]}</span></button>`).join('')}</div>
      <div class="btn-row"><button class="btn btn-outline" onclick="afaqP4ShiftLen(-1)">${L('احذف يوم', 'Remove day')}</button><button class="btn btn-outline" onclick="afaqP4ShiftLen(1)">${L('أضف يوم', 'Add day')}</button></div>` : ''}
    <div class="p3-lbl">${L('أول يوم بالنمط', 'First day of the pattern')}</div><input type="date" id="p4ShiftStart" class="p4-date" value="${esc(shiftDraft.start)}" onchange="afaqP4ShiftStart(this.value)">
    <div class="p3-lbl">${L('الأسبوعين الجايين', 'Next two weeks')}</div><div class="p4-next">${next}</div>
    <div class="p3-lbl">${L('يومك ينتهي الساعة', 'Your day ends at')}</div>
    <div class="p3-chips">${[0, 2, 4, 6].map(h => `<button type="button" class="p3-chip${de === h ? ' on' : ''}" onclick="afaqP4DayEnd(${h})">${h === 0 ? L('12 بالليل', 'Midnight') : L(`${h} الفجر`, `${h} AM`)}</button>`).join('')}</div>
    <p class="p3-note">${L('للدوام الليلي: اللي تسجّله قبل هالساعة ينحسب لليوم اللي قبله.', 'For night shifts: what you log before this hour counts for the previous day.')}</p>
    <div class="btn-row">${getData(K4.SHIFT, null) ? `<button class="btn btn-outline" onclick="afaqP4ShiftOff()">${L('أوقف المناوبات', 'Turn off')}</button>` : ''}<button class="btn btn-primary" onclick="afaqP4ShiftSave()">${L('حفظ', 'Save')}</button></div>`;
}
window.afaqP4ShiftPreset = function(id){ if(id === 'custom'){ shiftDraft.preset = 'custom'; } else { const p = PRESETS().find(x => x[0] === id); if(p){ shiftDraft.preset = id; shiftDraft.pattern = p[2].slice(); } } haptic('tap'); renderShift(); };
window.afaqP4ShiftCycle = function(i){ const order = ['work', 'day', 'night', 'off']; shiftDraft.pattern[i] = order[(order.indexOf(shiftDraft.pattern[i]) + 1) % order.length]; haptic('tap'); renderShift(); };
window.afaqP4ShiftLen = function(d){ if(d > 0 && shiftDraft.pattern.length < 28) shiftDraft.pattern.push('off'); if(d < 0 && shiftDraft.pattern.length > 2) shiftDraft.pattern.pop(); renderShift(); };
window.afaqP4ShiftStart = function(v){ if(/^\d{4}-\d{2}-\d{2}$/.test(v)){ shiftDraft.start = v; renderShift(); } };
window.afaqP4DayEnd = function(h){ setData(K4.DAYEND, h); haptic('tap'); renderShift(); };
window.afaqP4ShiftSave = function(){ setData(K4.SHIFT, shiftDraft); E().bust(); afaqCloseTopSheet(); showToast(L('انحفظ جدول المناوبات ✓', 'Shift rotation saved ✓')); haptic('success'); refresh(); syncAlarms(); };
window.afaqP4ShiftOff = function(){ localStorage.removeItem(K4.SHIFT); E().bust(); afaqCloseTopSheet(); refresh(); };

/* ---------- reminders for each habit ---------- */
function syncAlarms(){
  if(!has('scheduleHabitAlarms')) return;
  const out = []; const now = Date.now();
  for(let off = 0; off <= 1; off++){
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + off); const k = kOf(d); const pt = prayerOn(k);
    E().selected().forEach(id => {
      const s = E().sched(id); if(!E().isDue(id, k)) return; if(off === 0 && E().doneOn(id, todayKey())) return;
      let min = null;
      if(s.tod === 'prayer' && s.prayer && s.remindPrayer && pt) min = pt[s.prayer.p] + (s.prayer.off || 0);
      else if(s.tod !== 'prayer' && s.remind && /^\d{2}:\d{2}$/.test(s.remind)){ const [h, m] = s.remind.split(':').map(Number); min = h * 60 + m; }
      if(min === null) return;
      const at = new Date(d); at.setHours(0, 0, 0, 0); at.setMinutes(min); if(at.getTime() <= now) return;
      const g = E().goalFor(id, k);
      out.push({ at: at.getTime(), t: L(`حان وقت: ${E().label(id)}`, `Time for: ${E().label(id)}`), b: g && g.amount > 1 ? L(`هدفك اليوم ${g.amount} ${g.unit}`, `Today's goal: ${g.amount} ${g.unit}`) : L('خطوة صغيرة الحين تفرق.', 'A small step now makes a difference.') });
    });
  }
  out.sort((a, b) => a.at - b.at);
  try{ bridge().scheduleHabitAlarms(JSON.stringify(out.slice(0, 40))); }catch(e){}
  return out;
}

/* ---------- build my day (ابنِ يومي) ---------- */
const GOALS = () => [
  ['quran', L('القرآن', 'Quran'), [2, 4, 10], L('صفحة', 'pages')], ['reading', L('القراءة', 'Reading'), [5, 10, 20], L('صفحة', 'pages')],
  ['exercise', L('الرياضة', 'Exercise'), [10, 20, 40], L('دقيقة', 'minutes')], ['sleep', L('نوم أفضل', 'Better sleep'), [1, 1, 1], ''],
  ['water', L('شرب الماء', 'Water'), [8, 8, 8], L('كوب', 'cups')], ['english', L('الإنجليزي', 'English'), [10, 15, 25], L('دقيقة', 'minutes')],
  ['breathe', L('الهدوء', 'Calm'), [2, 5, 10], L('دقيقة', 'minutes')], ['family', L('الأهل', 'Family'), [1, 1, 1], '']
];
let bd = null;
function hm(min){ min = ((min % 1440) + 1440) % 1440; return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); }
function wakeMin(){ const [h, m] = bd.wake.split(':').map(Number); return h * 60 + m; }
function planFor(){
  const lvl = bd.mins === 10 ? 0 : bd.mins === 20 ? 1 : 2; const usePrayer = bd.prayer && !!prayerCfg();
  const endWork = bd.work === 'fixed' ? Number(bd.hours.split('-')[1]) + 12 : 17;
  const bed = wakeMin() - 8 * 60 - 30;
  const pr = { quran: ['fajr', 10], reading: ['isha', 30], exercise: ['asr', 30], english: ['maghrib', 20], breathe: ['dhuhr', 10], family: ['asr', 15] };
  const fixedT = { quran: wakeMin() + 20, reading: 21 * 60 + 30, exercise: (endWork + 1) * 60, english: 20 * 60, breathe: 13 * 60, family: 18 * 60, water: 10 * 60, sleep: bed };
  return bd.goals.map(id => {
    const g = GOALS().find(x => x[0] === id); const amount = g[2][lvl];
    const s = { freq: id === 'family' ? 'off' : 'daily', times: 3, days: [], tod: 'any', goal: null, remind: '', remindPrayer: false };
    if(usePrayer && pr[id]){ s.tod = 'prayer'; s.prayer = { p: pr[id][0], off: pr[id][1] }; s.remindPrayer = true; }
    else { const m = fixedT[id]; s.remind = hm(m); const mm = ((m % 1440) + 1440) % 1440; s.tod = mm < 720 ? 'morning' : mm < 1020 ? 'noon' : 'evening'; if(id === 'water') s.tod = 'any'; }
    if(isPro() && amount > 1) s.goal = { amount, unit: g[3] };
    return { id, s, amount, unit: g[3] };
  });
}
function bdBody(){
  const steps = [
    () => `<div class="p3-lbl">${L('متى تصحى عادة؟', 'When do you usually wake up?')}</div><div class="p3-chips">${['04:30', '05:30', '06:30', '07:30', '09:00'].map(t => `<button type="button" class="p3-chip${bd.wake === t ? ' on' : ''}" onclick="afaqP4Bd('wake','${t}')">${fmt(Number(t.slice(0, 2)) * 60 + Number(t.slice(3)))}</button>`).join('')}</div>`,
    () => `<div class="p3-lbl">${L('دوامك كيف؟', 'What is your work like?')}</div><div class="p3-chips">${[['fixed', L('دوام ثابت', 'Fixed hours')], ['shifts', L('مناوبات', 'Shifts')], ['none', L('بدون دوام', 'No job / studying')]].map(([v, t]) => `<button type="button" class="p3-chip${bd.work === v ? ' on' : ''}" onclick="afaqP4Bd('work','${v}')">${t}</button>`).join('')}</div>
      ${bd.work === 'fixed' ? `<div class="p3-lbl">${L('من الساعة كم لكم؟', 'Hours')}</div><div class="p3-chips">${['7-3', '8-5', '9-6'].map(v => `<button type="button" class="p3-chip${bd.hours === v ? ' on' : ''}" onclick="afaqP4Bd('hours','${v}')">${v.replace('-', L(' إلى ', ' to '))}</button>`).join('')}</div>` : ''}
      ${bd.work === 'shifts' ? `<p class="p3-note">${L('بعد ما نخلص تقدر تضبط نمط مناوباتك (برو)، وعاداتك تتبع أيام دوامك وإجازتك لحالها.', 'Afterwards you can set your shift pattern (Pro) and habits follow your days.')}</p>` : ''}`,
    () => `<div class="p3-lbl">${L('تحب تنظّم يومك حول مواقيت الصلاة؟', 'Organize your day around prayer times?')}</div><div class="p3-chips"><button type="button" class="p3-chip${bd.prayer ? ' on' : ''}" onclick="afaqP4Bd('prayer',1)">${L('إيه', 'Yes')}</button><button type="button" class="p3-chip${!bd.prayer ? ' on' : ''}" onclick="afaqP4Bd('prayer',0)">${L('لا، بأوقات ثابتة', 'No, fixed times')}</button></div>
      ${bd.prayer ? (prayerCfg() ? `<p class="p3-note">${L('مدينتك', 'Your city')}: ${esc((CITIES.find(c => c[0] === prayerCfg().city) || [])[AR() ? 1 : 2] || '')} · <button type="button" class="p3-link" onclick="afaqP4PrayerSetup()">${L('غيّر', 'Change')}</button></p>` : `<div class="p3-chips">${CITIES.slice(0, 15).map(x => `<button type="button" class="p3-chip" onclick="afaqP4Bd('city','${x[0]}')">${AR() ? x[1] : x[2]}</button>`).join('')}</div>`) : ''}`,
    () => `<div class="p3-lbl">${L('شو تبي تحسّن؟ (لين 5)', 'What do you want to improve? (up to 5)')}</div><div class="p3-chips">${GOALS().map(([id, t]) => `<button type="button" class="p3-chip${bd.goals.includes(id) ? ' on' : ''}" onclick="afaqP4Bd('goal','${id}')">${t}</button>`).join('')}</div>`,
    () => `<div class="p3-lbl">${L('كم دقيقة تقدر تعطي نفسك باليوم؟', 'How many minutes a day can you give yourself?')}</div><div class="p3-chips">${[10, 20, 40].map(m => `<button type="button" class="p3-chip${bd.mins === m ? ' on' : ''}" onclick="afaqP4Bd('mins',${m})">${m} ${L('دقيقة', 'min')}</button>`).join('')}</div>`,
    () => { const plan = planFor(); const pt = prayerOn(todayKey());
      return `<div class="p3-lbl">${L('روتينك المقترح', 'Your suggested routine')}</div><div class="p4-lite">${plan.map(x => { const when = x.s.tod === 'prayer' && pt ? `${PNAMES()[x.s.prayer.p]} + ${x.s.prayer.off} ${L('د', 'min')} (${fmt(pt[x.s.prayer.p] + x.s.prayer.off)})` : x.s.remind ? fmt(Number(x.s.remind.slice(0, 2)) * 60 + Number(x.s.remind.slice(3))) : L('على مدار اليوم', 'Through the day');
        return `<div><b>${esc((TPL.find(t => t[0] === x.id) ? (AR() ? TPL.find(t => t[0] === x.id)[1] : TPL.find(t => t[0] === x.id)[2]) : E().label(x.id)))}</b><span>${when}${x.amount > 1 ? ' · ' + x.amount + ' ' + esc(x.unit) + (isPro() ? '' : ' (' + L('العدّاد مع برو', 'counter with Pro') + ')') : ''}${x.s.freq === 'off' ? ' · ' + L('أيام الإجازة', 'days off') : ''}</span></div>`; }).join('')}</div>
        ${!isPro() && E().selected().length + plan.filter(x => !E().selected().includes(x.id)).length > 5 ? `<p class="p3-note">${L('بالمجاني توصل لـ 5 عادات، فبنضيف أول عادات لين توصل الحد.', 'Free keeps 5 habits, so we add the first ones up to the limit.')}</p>` : ''}
        <p class="p3-note">${L('تقدر تعدّل أي عادة بعدين من لوحة العادات.', 'You can edit any habit later on the habit board.')}</p>`; }
  ];
  const last = steps.length - 1; const canNext = bd.step !== 3 || bd.goals.length > 0;
  return `<h3>${L('ابنِ يومي', 'Build my day')}</h3><p class="sub">${L(`سؤال ${bd.step + 1} من ${steps.length}`, `Step ${bd.step + 1} of ${steps.length}`)}</p>${steps[bd.step]()}
    <div class="btn-row">${bd.step > 0 ? `<button class="btn btn-outline" onclick="afaqP4Bd('back')">${L('رجوع', 'Back')}</button>` : `<button class="btn btn-outline" onclick="afaqCloseTopSheet()">${L('إلغاء', 'Cancel')}</button>`}
    ${bd.step < last ? `<button class="btn btn-primary" ${canNext ? '' : 'disabled'} onclick="afaqP4Bd('next')">${L('التالي', 'Next')}</button>` : `<button class="btn btn-primary" onclick="afaqP4BdApply()">${L('ابنِ روتيني', 'Build my routine')}</button>`}</div>`;
}
window.afaqP4BuildDay = function(){ bd = { step: 0, wake: '06:30', work: 'fixed', hours: '8-5', prayer: !!prayerCfg(), goals: [], mins: 20 }; const sh = window.afaqOpenSheet(`<div id="p4BdBody">${bdBody()}</div>`); sh.classList.add('p3-sheet'); };
window.afaqP4Bd = function(f, v){
  if(!bd) return;
  if(f === 'next') bd.step = Math.min(5, bd.step + 1); else if(f === 'back') bd.step = Math.max(0, bd.step - 1);
  else if(f === 'goal'){ const i = bd.goals.indexOf(v); if(i >= 0) bd.goals.splice(i, 1); else if(bd.goals.length < 5) bd.goals.push(v); }
  else if(f === 'prayer') bd.prayer = !!v;
  else if(f === 'city'){ const ct = CITIES.find(x => x[0] === v); if(ct) setData(K4.PRAYER, { city: v, lat: ct[3], lng: ct[4], method: ct[5], asr: 1 }); }
  else bd[f] = v;
  haptic('tap'); const b = document.getElementById('p4BdBody'); if(b) b.innerHTML = bdBody();
};
window.afaqP4BdApply = function(){
  const plan = planFor(); let sel = E().selected().slice(); let added = 0, skipped = 0;
  plan.forEach(x => { if(!sel.includes(x.id)){ if(!isPro() && sel.length >= 5){ skipped++; return; } sel.push(x.id); added++; } E().setSched(x.id, x.s); });
  setData(K.HABITS_SEL, sel); setData(K4.BUILT, todayKey()); E().bust();
  afaqCloseTopSheet(); haptic('success'); if(window.afaqConfetti) window.afaqConfetti(80);
  showToast(L(`جهز روتينك ✓ ${added} عادات جديدة${skipped ? '، و' + skipped + ' تنتظر برو' : ''}`, `Routine ready ✓ ${added} new habits${skipped ? ', ' + skipped + ' waiting for Pro' : ''}`));
  const shifts = bd.work === 'shifts'; bd = null; refresh(); syncAlarms();
  if(shifts) setTimeout(() => isPro() ? afaqP4ShiftSetup() : showToast(L('جدول المناوبات من الإعدادات مع برو', 'Shift rotation is in settings with Pro')), 600);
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
  return { ws, cur, prev, best: rated[0], worst: rated.length > 1 ? rated[rated.length - 1] : null, bestDay: bestDay && bestDay[0] >= 0 ? new Date(2024, 0, 7 + bestDay[1], 12).toLocaleDateString(AR() ? 'ar-EG' : 'en-US', { weekday: 'long' }) : null,
    bestTime: bestB ? bucketName[bestB] : null, work: wk[1] ? Math.round(wk[0] / wk[1] * 100) : null, off: of[1] ? Math.round(of[0] / of[1] * 100) : null, tip: (E().coach().tip || {}).text || '' };
}
window.afaqP4Report = function(){
  const r = report(); const pro = isPro(); setData(K4.REPORT, r.ws);
  const delta = r.cur.pct !== null && r.prev.pct !== null ? r.cur.pct - r.prev.pct : null;
  const line = (ic2, t, v) => `<div class="p4-rline"><span>${ic2} ${t}</span><b>${v}</b></div>`;
  const deep = `${r.worst ? line('📉', L('أكثر عادة تعثّرت', 'Hardest habit'), esc(E().label(r.worst[0])) + ' · ' + r.worst[1] + '%') : ''}
    ${r.bestDay ? line('📅', L('أقوى يوم لك', 'Your strongest day'), esc(r.bestDay)) : ''}
    ${r.bestTime ? line('🕐', L('أفضل وقت تنجز فيه', 'Your best time'), esc(r.bestTime)) : ''}
    ${r.work !== null ? line('💼', L('التزامك أيام الدوام', 'On work days'), r.work + '%') : ''}${r.off !== null ? line('🌴', L('التزامك أيام الإجازة', 'On days off'), r.off + '%') : ''}
    ${r.cur.part ? line('🌿', L('إنجازات مخففة', 'Light wins'), r.cur.part) : ''}
    ${r.tip ? `<div class="p4-rtip"><small>${L('اقتراح الأسبوع الجاي', 'Next week')}</small><p>${esc(r.tip)}</p></div>` : ''}`;
  window.__p4ShareReport = function(){ const t = `${L('حصاد أسبوعي في آفاق 🌱', 'My week in Afaq 🌱')}\n${L('أنجزت', 'Done')} ${r.cur.d} ${L('من', 'of')} ${r.cur.d + r.cur.m} · ${r.cur.pct === null ? '—' : r.cur.pct + '%'}${r.best ? '\n🏆 ' + E().label(r.best[0]) : ''}${r.bestDay ? '\n📅 ' + r.bestDay : ''}\n${L('تطبيق آفاق | تطوير الحياة', 'Afaq | Life Development')}`; if(has('shareText')) bridge().shareText(t); };
  const sh = window.afaqOpenSheet(`<div class="p4-report"><h3>${L('حصاد أسبوعك 🌱', 'Your week\'s harvest 🌱')}</h3>
    <div class="p4-rhead"><b>${r.cur.pct === null ? '—' : r.cur.pct + '%'}</b><span>${L(`أنجزت ${r.cur.d} من ${r.cur.d + r.cur.m}`, `${r.cur.d} of ${r.cur.d + r.cur.m} done`)}${delta === null ? '' : ' · ' + (delta >= 0 ? '▲ ' : '▼ ') + Math.abs(delta) + L(' عن اللي قبله', ' vs before')}</span></div>
    ${r.best ? line('🏆', L('أقوى عادة', 'Strongest habit'), esc(E().label(r.best[0])) + ' · ' + r.best[1] + '%') : ''}
    ${pro ? deep + `<div class="btn-row"><button class="btn btn-primary" onclick="__p4ShareReport()">${L('شارك حصادك', 'Share')}</button></div>` : `<div class="p3-locked"><div class="p3-blurwrap" aria-hidden="true">${deep || line('📅', L('أقوى يوم لك', 'Your strongest day'), '—')}</div><div class="p3-lockcta" style="inset:10px 0 auto"><b>${L('باقي حصادك مع برو', 'The rest is in Pro')}</b><p>${L('أقوى يوم، أفضل وقت، الدوام مقابل الإجازة، واقتراح الأسبوع الجاي.', 'Best day, best time, work vs days off, and next week\'s tip.')}</p><button class="btn btn-primary" onclick="afaqCloseTopSheet(); afaqOpenPaywall('report')">${L('افتح مع برو', 'Unlock with Pro')}</button></div></div>`}</div>`);
  sh.classList.add('p3-sheet'); refresh();
};

/* ---------- more programs (original content) ---------- */
try{ (window.AFAQ_CHALLENGES || []).push(
  { id: 'comeback7', days: 7, free: true, ar: ['العودة بعد الانقطاع', 'رجعتك أهم من كمالك. سبع أيام ترجعك للمسار بهدوء.'], en: ['Coming back', 'Returning matters more than being perfect. Seven gentle days.'],
    steps: [['اختر عادة وحدة كانت تريحك، وسوّها اليوم بأصغر شكل.', 'Pick one habit that used to help you and do its smallest form today.'], ['اكتب جملة: ليش وقفت؟ بدون لوم.', 'Write one line: why did you stop? No blame.'], ['اربطها بوقت ثابت، مثل بعد صلاة أو بعد القهوة.', 'Tie it to a fixed moment, like after a prayer or coffee.'], ['جهّز اللي تحتاجه من الليل.', 'Prepare what you need the night before.'], ['إذا ما قدرت، سوّ نص الخطوة. النص ينحسب.', 'If you can\'t, do half. Half counts.'], ['ضيف عادة ثانية صغيرة جدًا.', 'Add a second, very small habit.'], ['راجع أسبوعك واحتفل برجعتك.', 'Look back at your week and celebrate coming back.']] },
  { id: 'procrast21', days: 21, ar: ['وداعًا للتسويف', 'خطوة الدقيقتين، وتقسيم المهام، وبداية بدون مثالية.'], en: ['Beat procrastination', 'The two-minute start, breaking tasks down, starting imperfectly.'],
    weeks: [['أسبوع البداية الصغيرة', 'Tiny starts'], ['أسبوع التقسيم', 'Breaking it down'], ['أسبوع الإنجاز', 'Getting it done']],
    steps: [['اختر مهمة مأجّلة واشتغل عليها دقيقتين بس.', 'Pick a postponed task and work on it for just two minutes.'], ['قسّم مهمة كبيرة لـ 3 خطوات صغيرة.', 'Split one big task into 3 small steps.'], ['سكّر الإشعارات 25 دقيقة واشتغل.', 'Silence notifications for 25 minutes and work.'], ['سوّ أصعب مهمة أول الصبح.', 'Do the hardest task first thing.'], ['خلّص شي بنسبة 80% وسلّمه.', 'Finish something to 80% and hand it in.'], ['قول لأحد شو بتخلص اليوم.', 'Tell someone what you\'ll finish today.'], ['اكتب 3 مهام لبكرة قبل ما تنام.', 'Write 3 tasks for tomorrow before bed.']] },
  { id: 'ramadan21', days: 21, ar: ['الاستعداد لرمضان', 'جهّز نومك وأكلك ووردك قبل الشهر بثلاث أسابيع.'], en: ['Getting ready for Ramadan', 'Prepare sleep, food and Quran reading three weeks ahead.'],
    weeks: [['أسبوع النوم', 'Sleep'], ['أسبوع الورد', 'Quran'], ['أسبوع النية', 'Intention']],
    steps: [['قدّم نومك ربع ساعة الليلة.', 'Go to bed 15 minutes earlier tonight.'], ['اقرأ صفحتين من القرآن بعد الفجر.', 'Read two pages of Quran after Fajr.'], ['خفّف القهوة كوب واحد.', 'Cut one cup of coffee.'], ['اكتب خطة ختمتك: كم صفحة باليوم؟', 'Plan your khatma: how many pages a day?'], ['جرّب صيام يوم إذا تقدر.', 'Try fasting one day if you can.'], ['خفّف السكر بوجبة وحدة.', 'Cut sugar from one meal.'], ['اكتب نيّتك لرمضان بجملة.', 'Write your Ramadan intention in one line.']] }
); }catch(e){}

/* ---------- settings: your routine ---------- */
function routineCard(){
  const c = prayerCfg(); const sh = getData(K4.SHIFT, null); const pro = isPro(); const de = Number(getData(K4.DAYEND, 0)) || 0;
  const row = (t, v, act, lock) => `<button type="button" class="p4-srow" onclick="${act}"><span><b>${t}</b><small>${v}</small></span>${lock && !pro ? '<b class="pro-badge">' + L('برو', 'Pro') + '</b>' : '<span class="chev">‹</span>'}</button>`;
  return `<h3>${ic('calendar')} <span>${L('روتينك', 'Your routine')}</span></h3>
    ${row(L('ابنِ يومي', 'Build my day'), L('روتين جاهز من 5 أسئلة', 'A ready routine from 5 questions'), 'afaqP4BuildDay()')}
    ${row(L('مواقيت الصلاة', 'Prayer times'), c ? esc((CITIES.find(x => x[0] === c.city) || [])[AR() ? 1 : 2] || '') + ' · ' + esc(METHOD_NAMES()[c.method] || '') : L('اختر مدينتك', 'Pick your city'), 'afaqP4PrayerSetup()')}
    ${row(L('جدول المناوبات', 'Shift rotation'), sh && pro ? L(`نمط ${sh.pattern.length} أيام`, `${sh.pattern.length}-day pattern`) + (de ? ' · ' + L(`يومك ينتهي ${de} الفجر`, `day ends ${de} AM`) : '') : L('4×4، صباحي وليلي، 12/36، أو نمطك', '4×4, day/night, 12/36, or your own'), 'afaqP4ShiftSetup()', true)}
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
    <div class="p4-quick"><button type="button" onclick="afaqP4Rescue()">😮‍💨 ${L('اليوم متعبني', 'Rough day')}</button><button type="button" onclick="afaqP4Report()">🌱 ${L('حصاد الأسبوع', 'Weekly harvest')}</button></div></div>`); }
  const lastWs = addK(E().weekStart(todayKey()), -7); const seen = getData(K4.REPORT, '');
  if(seen !== lastWs && !document.getElementById('p4ReportCard')){ const st = weekStats(lastWs); if(st.d + st.m >= 5){ const mc = document.getElementById('p4ModeCard');
    if(mc) mc.insertAdjacentHTML('afterend', `<div class="card p4-reportcard" id="p4ReportCard" onclick="afaqP4Report()"><b>${L('حصاد أسبوعك جاهز 🌱', 'Your weekly harvest is ready 🌱')}</b><span>${st.pct}% · ${L(`أنجزت ${st.d} من ${st.d + st.m}`, `${st.d} of ${st.d + st.m} done`)}</span></div>`); } }
  if(!getData(K4.BUILT, '') && E().selected().length <= 2 && !document.getElementById('p4BuildCard')){
    const sec = scr.querySelector('.v2-section-title');
    if(sec) sec.insertAdjacentHTML('beforebegin', `<div class="card p4-buildcard" id="p4BuildCard"><b>${L('ابنِ يومي بدقيقة', 'Build my day in a minute')}</b><p>${L('5 أسئلة عن صحيانك ودوامك والصلاة، ونجهّز لك روتين يناسبك.', '5 questions on your wake time, work and prayers, and we set up a routine that fits.')}</p><button class="btn btn-primary" onclick="afaqP4BuildDay()">${L('يلا نبدأ', 'Let\'s start')}</button></div>`);
  }
}

/* ---------- paywall wording ---------- */
window.AFAQ_P4 = { PT, prayerOn, prayerToday: () => prayerOn(todayKey()), prayerName: p => PNAMES()[p], fmt, homeExtras, syncAlarms, report, planFor: () => planFor(), setMode, rescuesLeft, CITIES,
  paywallHead: src => src === 'habits' ? [L('طموحك أكبر من خمس عادات 🌱', 'Your ambition is bigger than five habits 🌱'), L('كمّل بناء روتينك بلا حدود، مع مدربك وتقاريرك.', 'Keep building without limits, with your coach and reports.')]
    : src === 'rescue' ? [L('أيامك الصعبة ما تكسر سلسلتك', 'Hard days won\'t break your streak'), L('إنقاذ اليوم بلا حد، وأهداف مختلفة لكل نوع يوم.', 'Unlimited rough-day rescues, and targets per day type.')]
    : src === 'shifts' || src === 'modes' ? [L('روتين يتبع دوامك', 'A routine that follows your shifts'), L('مناوبات، يوم متعب، سفر، ويومك ينتهي الساعة اللي تختارها.', 'Shift patterns, tired and travel days, and your own end-of-day hour.')]
    : src === 'prayer' ? [L('عاداتك حول صلاتك', 'Your habits around your prayers'), L('اربط كل عاداتك بمواقيت الصلاة، وتتحرك التذكيرات معها طول السنة.', 'Link all your habits to prayer times, with reminders that move all year.')]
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
    setTimeout(() => { showToast(L('انحفظت عادتك ✓ وتنتظرك بالقائمة لين يصير لها مكان باللوحة', 'Your habit is saved ✓ and waits in your list until there is room on the board')); paywall('habits'); }, 400);
  };
}

/* ---------- boot ---------- */
const _go = window.go;
window.go = go = function(name){ _go(name); if(name === 'settings') enhanceSettings(); };
const _goTab = window.goTab;
window.goTab = goTab = function(tab){ _goTab(tab); if(tab === 'settings') enhanceSettings(); };
const _save = window.afaqP3SaveSched;
window.afaqP3SaveSched = function(){ _save(); syncAlarms(); };
const _tap = window.afaqP3Tap;
window.afaqP3Tap = function(id, el){ _tap(id, el); syncAlarms(); };
const _onPro = window.afaqOnProState;
window.afaqOnProState = function(s){ _onPro(s); syncAlarms(); if(document.getElementById('p4RoutineCard')) enhanceSettings(); };
function boot(){ syncAlarms(); document.addEventListener('visibilitychange', () => { if(!document.hidden) syncAlarms(); }); }
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 60)); else setTimeout(boot, 60);
})();
