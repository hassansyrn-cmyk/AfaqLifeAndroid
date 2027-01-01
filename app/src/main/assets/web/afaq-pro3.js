/* ============================================================
   آفاق برو — المرحلة 3
   جدولة لكل عادة، تحليلات عميقة، المدرب الأسبوعي، تحديات عربية،
   ودجة عاداتك اليوم، وثيمات برو. يُحمَّل بعد afaq-pro.js.
   مفاتيح جديدة فقط بجانب afaq3_؛ لا يغيّر أي مفتاح موجود.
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
const KS = { SCHED: P + 'habit_sched', QTY: P + 'habit_qty', CH: P + 'challenges', THEME: P + 'pro_theme', COACH: P + 'coach' };

/* ---------- dates ---------- */
function keyOf(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function fromKey(k){ const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); }
function addDays(k, n){ const d = fromKey(k); d.setDate(d.getDate() + n); return keyOf(d); }
function today(){ return todayKey(); }
function weekStart(k){ const ws = cached(K.FLEX_WEEKSTART, 6); const d = fromKey(k); const back = (d.getDay() - ws + 7) % 7; d.setDate(d.getDate() - back); return keyOf(d); }
function dowName(i, short){ const base = new Date(2024, 0, 7 + i, 12); return base.toLocaleDateString(AR() ? 'ar-EG-u-nu-latn' : 'en-US', { weekday: short ? 'short' : 'long' }); }

/* ---------- read cache (one pass of rendering reads localStorage once) ---------- */
let memo = null;
function cached(key, fb){
  if(!memo){ memo = {}; Promise.resolve().then(() => { memo = null; }); }
  if(!(key in memo)) memo[key] = getData(key, fb);
  return memo[key];
}
function bust(){ memo = null; }

/* ---------- schedule engine ---------- */
const DEF = { freq: 'daily', times: 3, days: [], tod: 'any', goal: null };
function allSched(){ return cached(KS.SCHED, {}); }
function sched(id){ const s = Object.assign({}, DEF, allSched()[id] || {}); if(!Array.isArray(s.days)) s.days = []; return s; }
function setSched(id, s){ const all = getData(KS.SCHED, {}); all[id] = s; setData(KS.SCHED, all); bust(); }
function flexDay(k){ return cached(K.FLEX_DAYS, {})[k] || ''; }
const KM = { MODE: P + 'day_mode', SHIFT: P + 'shift', PARTIAL: P + 'habit_partial', TIMES: P + 'habit_times' };
// دورة المناوبات (برو): نمط يتكرر من تاريخ بداية
function rotationKind(k){
  const sh = cached(KM.SHIFT, null); if(!sh || !Array.isArray(sh.pattern) || !sh.pattern.length || !sh.start || !isPro()) return '';
  const n = Math.round((fromKey(k) - fromKey(sh.start)) / 86400000); const L2 = sh.pattern.length;
  return sh.pattern[((n % L2) + L2) % L2] || '';
}
// يوم غير معلّم: المناوبة إذا موجودة، وإلا الجمعة والسبت إجازة والباقي دوام
function isWork(k){ const f = flexDay(k); if(['morning','evening','night'].includes(cached(KM.MODE,{})[k])) return true; if(f) return f === 'work'; const r = rotationKind(k); if(r) return r !== 'off'; const d = fromKey(k).getDay(); return d !== 5 && d !== 6; }
function dayMode(k){ const m = cached(KM.MODE, {})[k]; if(m === 'tired' || m === 'travel' || m === 'excused' || (isPro() && ['busy','exam','ramadan','night','morning','evening'].includes(m))) return m; if(window.AfaqMonth?.day(k))return 'ramadan'; return isWork(k) ? 'work' : 'off'; }
function isPartial(id, k){ const pa = cached(KM.PARTIAL, {}); return !!(pa[id] && pa[id][k]); }
function doneOn(id, k){ const p = cached(K.HABIT_PROG, {}); return !!(p[id] && p[id].days && p[id].days[k]); }
function weekCount(id, k, uptoExclusive){
  let n = 0, d = weekStart(k);
  for(let i = 0; i < 7; i++){ if(uptoExclusive && d >= k) break; if(doneOn(id, d)) n++; d = addDays(d, 1); }
  return n;
}
function isDue(id, k){
  const s = sched(id), dow = fromKey(k).getDay(), mode = dayMode(k);
  if(mode === 'excused') return false;                              // عذر اليوم: ولا عادة مطلوبة
  if(s.modes && s.modes[mode] && s.modes[mode].skip) return false;
  if(s.freq === 'days') return s.days.length ? s.days.includes(dow) : true;
  if(s.freq === 'work') return isWork(k);
  if(s.freq === 'off') return !isWork(k);
  if(s.freq === 'weekly') return doneOn(id, k) || weekCount(id, k, true) < (s.times || 3);
  return true;
}
// حالة يوم: done / missed / rest  (اليوم الحالي غير المنجز = rest لأنه ما خلص)
function status(id, k){
  if(doneOn(id, k)) return 'done';
  const t = today(); if(k >= t) return 'rest';
  const f = firstDay(id); if(!f || k < f) return 'rest';           // قبل ما تبدأ العادة ما في تفويت
  if(dayMode(k) === 'excused') return 'rest';
  const s = sched(id);
  if(s.freq === 'weekly'){
    const ws = weekStart(k), we = addDays(ws, 6);
    if(we >= t) return 'rest';                       // الأسبوع لسا ماشي
    // Count only missing weekly slots, assigning them to the last eligible days.
    let missing=(s.times || 3)-weekCount(id,ws,false);
    for(let day=we;day>k && missing>0;day=addDays(day,-1)){
      if(!doneOn(id,day) && dayMode(day)!=='excused') missing--;
    }
    return missing>0 ? 'missed':'rest';
  }
  return isDue(id, k) ? 'missed' : 'rest';
}
function firstDay(id){ const p = cached(K.HABIT_PROG, {}); if(memo && memo['fd:' + id] !== undefined) return memo['fd:' + id]; const ks = Object.keys((p[id] && p[id].days) || {}).filter(k => p[id].days[k]).sort(); const r = ks[0] || null; if(memo) memo['fd:' + id] = r; return r; }
function strength(id){
  const start = firstDay(id); if(!start) return 0;
  const a = Math.pow(0.5, 1 / 14); let s = 0, k = start > addDays(today(), -365) ? start : addDays(today(), -365);
  const t = today();
  while(k <= t){ const st = status(id, k); if(st === 'done') s = s * a + (1 - a); else if(st === 'missed') s = s * a; k = addDays(k, 1); }
  return Math.round(s * 100);
}
function streak(id){
  const s = sched(id);
  if(s.freq === 'weekly'){
    let n = 0, ws = weekStart(today());
    if(weekCount(id, ws, false) >= s.times) n++;
    ws = addDays(ws, -7);
    for(let i = 0; i < 104; i++){ if(weekCount(id, ws, false) >= s.times) n++; else break; ws = addDays(ws, -7); }
    return n;
  }
  let n = 0, k = today(); if(!doneOn(id, k)) k = addDays(k, -1);
  for(let i = 0; i < 400; i++){ const st = status(id, k); if(st === 'done') n++; else if(st === 'missed') break; k = addDays(k, -1); }
  return n;
}
function bestStreak(id){
  const start = firstDay(id); if(!start) return 0;
  let best = 0, cur = 0, k = start; const t = today();
  while(k <= t){ const st = status(id, k); if(st === 'done'){ cur++; best = Math.max(best, cur); } else if(st === 'missed') cur = 0; k = addDays(k, 1); }
  return best;
}
function rate(id, days, filter){
  let d = 0, m = 0;
  for(let i = 0; i < days; i++){ const k = addDays(today(), -i); if(filter && !filter(k)) continue; const st = status(id, k); if(st === 'done') d++; else if(st === 'missed') m++; }
  return { pct: d + m ? Math.round(d / (d + m) * 100) : null, done: d, missed: m };
}
function weekdayRates(id, days){
  const out = Array.from({ length: 7 }, () => ({ d: 0, m: 0 }));
  for(let i = 0; i < (days || 91); i++){ const k = addDays(today(), -i); const st = status(id, k); const w = fromKey(k).getDay(); if(st === 'done') out[w].d++; else if(st === 'missed') out[w].m++; }
  return out.map(x => x.d + x.m ? Math.round(x.d / (x.d + x.m) * 100) : null);
}
function heat(id, weeks){
  const start = addDays(weekStart(today()), -7 * ((weeks || 26) - 1)); const cells = [];
  for(let i = 0; i < 7 * (weeks || 26); i++){ const k = addDays(start, i); cells.push({ k, st: k > today() ? 'future' : status(id, k) }); }
  return cells;
}
function weeklyTrend(id, weeks){
  const out = []; let ws = weekStart(today());
  for(let i = 0; i < weeks; i++){ let d = 0, m = 0; for(let j = 0; j < 7; j++){ const st = status(id, addDays(ws, j)); if(st === 'done') d++; else if(st === 'missed') m++; } out.unshift(d + m ? Math.round(d / (d + m) * 100) : null); ws = addDays(ws, -7); }
  return out;
}
function correlation(sel){
  let best = null;
  sel.forEach(a => sel.forEach(b => {
    if(a === b) return; let ad = 0, adb = 0, an = 0, anb = 0;
    for(let i = 1; i <= 60; i++){ const k = addDays(today(), -i); const sa = status(a, k), sb = status(b, k); if(sa === 'rest' || sb === 'rest') continue;
      if(sa === 'done'){ ad++; if(sb === 'done') adb++; } else { an++; if(sb === 'done') anb++; } }
    if(ad < 6 || an < 4) return;
    const diff = Math.round((adb / ad - anb / an) * 100);
    if(diff >= 15 && (!best || diff > best.diff)) best = { a, b, diff };
  }));
  return best;
}

/* ---------- amount goals (Pro) ---------- */
function qtyGet(id, k){ return ((getData(KS.QTY, {})[id] || {})[k]) || 0; }
function qtySet(id, k, v){ const q = getData(KS.QTY, {}); q[id] = q[id] || {}; q[id][k] = v; setData(KS.QTY, q); bust(); }
function goalFor(id, k){
  if(!isPro()) return null; const s = sched(id); const mode = dayMode(k || today());
  const base = s.goal && s.goal.amount > 1 ? s.goal : null; const mt = s.modes && (s.modes[mode] || (['morning','evening','night'].includes(mode) && s.modes.work));
  if(mt && mt.amount > 0) return { amount: mt.amount, unit: (base && base.unit) || L('مرة', 'times') };
  if(!base) return null;
  if(mode === 'tired' || mode === 'busy' || mode === 'exam') return { amount: Math.max(1, Math.round(base.amount / 4)), unit: base.unit, lite: true };
  return base;
}
function hasGoal(id){ const g = goalFor(id, today()); return !!(g && g.amount > 1); }
function setDone(id, k, on){
  const prog = getData(K.HABIT_PROG, {}); if(!prog[id]) prog[id] = { days: {} }; if(!prog[id].days) prog[id].days = {};
  prog[id].days[k] = !!on; setData(K.HABIT_PROG, prog);
  if(on && k === today()){ const tm = getData(KM.TIMES, {}); tm[id] = tm[id] || {}; const d = new Date(); tm[id][k] = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); setData(KM.TIMES, tm); }
  const pa = getData(KM.PARTIAL, {}); pa[id] = pa[id] || {}; if(on && dayMode(k) === 'tired') pa[id][k] = true; else delete pa[id][k]; setData(KM.PARTIAL, pa);
  bust();
  if(on) rewardOnce('habit:' + id + ':' + k, 5);
}

/* ---------- labels ---------- */
function pool(){ return afaqHabitPool(currentLang()); }
function label(id){ const h = pool().find(x => x.id === id); return h ? h.label : id; }
function iconOf(id){ const h = pool().find(x => x.id === id); return h ? h.icon : 'sparkle'; }
function selected(){ return getData(K.HABITS_SEL, ['water', 'reading']); }
const TOD = () => ({ morning: L('الصباح', 'Morning'), noon: L('الظهر', 'Afternoon'), evening: L('المساء', 'Evening'), any: L('أي وقت', 'Anytime') });
function freqText(s){
  if(s.freq === 'weekly') return L(`${s.times} مرات في الأسبوع`, `${s.times}× a week`);
  if(s.freq === 'days') return s.days.length ? s.days.slice().sort().map(d => dowName(d, true)).join('، ') : L('كل يوم', 'Every day');
  if(s.freq === 'work') return L('أيام الدوام', 'Work days');
  if(s.freq === 'off') return L('أيام الإجازة', 'Days off');
  return L('كل يوم', 'Every day');
}

/* ---------- schedule sheet ---------- */
let draft = null, draftId = null;
const MODES = () => [['work', L('دوام', 'Work')], ['off', L('إجازة', 'Day off')], ['tired', L('متعب', 'Tired')], ['travel', L('سفر', 'Travel')], ['busy',L('مزدحم','Busy')], ['exam',L('امتحانات','Exams')], ['ramadan',L('رمضان','Ramadan')], ['morning',L('صباحي','Morning shift')], ['evening',L('مسائي','Evening shift')], ['night',L('ليلي','Night shift')]];
const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
function prayerLinksUsed(){ const all = allSched(); return Object.keys(all).filter(id => id !== draftId && all[id] && all[id].tod === 'prayer' && selected().includes(id)).length; }
function prayerPart(s){
  const P4 = window.AFAQ_P4; const pt = P4 && P4.prayerToday ? P4.prayerToday() : null; const pr = s.prayer || { p: 'fajr', off: 15 };
  if(!pt) return `<button type="button" class="p3-lockrow" onclick="afaqCloseTopSheet(); afaqP4PrayerSetup()">${L('اختر مدينتك أولًا لنحسب مواقيت الصلاة على جوالك', 'Pick your city first so prayer times can be calculated on your phone')}</button>`;
  const offs = [-30, -15, 0, 10, 15, 30, 60];
  const offTxt = o => o === 0 ? L('وقتها', 'At it') : o < 0 ? L(`قبل ${-o} د`, `${-o} min before`) : L(`بعد ${o} د`, `${o} min after`);
  return `<div class="p3-chips">${PRAYERS.map(p => chip(pr.p === p, `${esc(P4.prayerName(p))} ${P4.fmt(pt[p])}`, `afaqP3Draft('prayer','${p}')`)).join('')}</div>
    <div class="p3-chips">${offs.map(o => chip((pr.off || 0) === o, offTxt(o), `afaqP3Draft('poff',${o})`)).join('')}</div>`;
}
function modesPart(s){
  const goal = s.goal && s.goal.amount > 1; const m = s.modes || {};
  return MODES().filter(([k]) => goal || k === 'tired' || k === 'travel').map(([k, t]) => { const v = m[k] || {}; const skip = !!v.skip; const amt = v.amount || (goal ? (['tired','busy','exam'].includes(k) ? Math.max(1, Math.round(s.goal.amount / 4)) : s.goal.amount) : 0);
    return `<div class="p3-mrow"><span>${t}</span>${goal && !skip ? `<button type="button" aria-label="${L('أقل', 'Less')}" onclick="afaqP3Draft('mamount',-1,'${k}')">−</button><b>${amt}</b><button type="button" aria-label="${L('أكثر', 'More')}" onclick="afaqP3Draft('mamount',1,'${k}')">+</button>` : `<span class="p3-mflex"></span>`}
      ${k === 'work' || k === 'off' ? '' : chip(skip, L('تخطٍّ', 'Skip'), `afaqP3Draft('mskip',1,'${k}')`)}</div>`; }).join('');
}
function chip(on, txt, act, locked){ return `<button type="button" class="p3-chip${on ? ' on' : ''}${locked ? ' locked' : ''}" aria-pressed="${on}" onclick="${act}">${txt}${locked ? ' <b class="pro-badge">' + L('برو', 'Pro') + '</b>' : ''}</button>`; }
function schedBody(){
  const s = draft, pro = isPro(); const tods = TOD();
  const freqs = [['daily', L('كل يوم', 'Every day')], ['weekly', L('عدد مرات في الأسبوع', 'Times a week')], ['days', L('أيام محددة', 'Specific days')], ['work', L('أيام الدوام', 'Work days')], ['off', L('أيام الإجازة', 'Days off')]];
  const units = AR() ? ['مرة', 'كوب', 'دقيقة', 'صفحة', 'ركعة', 'ألف خطوة'] : ['times', 'cups', 'minutes', 'pages', 'sets', 'k steps'];
  return `<h3>${esc(label(draftId))}</h3><p class="sub">${L('متى تريد أن تؤديها؟ غيابك في يوم غير مطلوب لا يقطع سلسلتك.', 'When do you want to do it? Skipping a day that isn\'t scheduled never breaks your streak.')}</p>
    <div class="p3-lbl">${L('التكرار', 'Repeat')}</div><div class="p3-chips">${freqs.map(([v, t]) => chip(s.freq === v, t, `afaqP3Draft('freq','${v}')`)).join('')}</div>
    ${s.freq === 'weekly' ? `<div class="p3-step"><button type="button" aria-label="${L('أقل', 'Fewer')}" onclick="afaqP3Draft('times',-1)">−</button><b>${s.times}</b><span>${L('مرات في الأسبوع', 'times a week')}</span><button type="button" aria-label="${L('أكثر', 'More')}" onclick="afaqP3Draft('times',1)">+</button></div>` : ''}
    ${s.freq === 'days' ? `<div class="p3-chips">${[6, 0, 1, 2, 3, 4, 5].map(d => chip(s.days.includes(d), dowName(d, true), `afaqP3Draft('day',${d})`)).join('')}</div>` : ''}
    ${s.freq === 'work' || s.freq === 'off' ? `<p class="p3-note">${L('تُحدَّد أيام دوامك وإجازتك من "أسبوعك بطريقتك". اليوم غير المحدد: الجمعة والسبت إجازة.', 'Mark your work days and days off in "Your Week". Unmarked: Friday and Saturday are days off.')}</p>` : ''}
    <div class="p3-lbl">${L('وقت اليوم', 'Time of day')}</div><div class="p3-chips">${Object.keys(tods).map(v => chip(s.tod === v, tods[v], `afaqP3Draft('tod','${v}')`)).join('')}${chip(s.tod === 'prayer', L('حول الصلاة', 'Around prayer'), `afaqP3Draft('tod','prayer')`, !pro && prayerLinksUsed() >= 1 && s.tod !== 'prayer')}</div>
    ${s.tod === 'prayer' ? prayerPart(s) : ''}
    <div class="p3-lbl">${L('تذكير', 'Reminder')}</div>
    ${s.tod === 'prayer' ? `<div class="p3-chips">${chip(!!s.remindPrayer, L('ذكّرني في وقتها', 'Remind me then'), `afaqP3Draft('remindPrayer',1)`)}</div>`
      : `<div class="p3-step"><input type="time" id="p3Remind" value="${esc(s.remind || '')}" aria-label="${L('وقت التذكير', 'Reminder time')}" onchange="afaqP3Draft('remind',this.value)">${s.remind ? `<button type="button" aria-label="${L('دون تذكير', 'No reminder')}" onclick="afaqP3Draft('remind','')">×</button>` : ''}</div>`}
    <div class="p3-lbl">${L('هدف حسب نوع اليوم', 'Target by day type')} ${pro ? '' : '<b class="pro-badge">' + L('برو', 'Pro') + '</b>'}</div>
    ${pro ? modesPart(s) : `<button type="button" class="p3-lockrow" onclick="afaqCloseTopSheet(); afaqOpenPaywall('modes')">${L('مثلًا: قراءة 10 دقائق في الدوام و30 في الإجازة وصفحتين في اليوم المتعب، أو تخطيها في السفر', 'E.g. read 10 min on work days, 30 on days off, 2 pages when tired, skip when travelling')}</button>`}
    <div class="p3-lbl">${L('هدف كمّي', 'Amount goal')} ${pro ? '' : '<b class="pro-badge">' + L('برو', 'Pro') + '</b>'}</div>
    ${pro ? `<div class="p3-step"><button type="button" aria-label="${L('أقل', 'Less')}" onclick="afaqP3Draft('amount',-1)">−</button><b>${(s.goal && s.goal.amount) || 1}</b>
      <select aria-label="${L('الوحدة', 'Unit')}" onchange="afaqP3Draft('unit',this.value)">${units.map(u => `<option ${s.goal && s.goal.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select>
      <button type="button" aria-label="${L('أكثر', 'More')}" onclick="afaqP3Draft('amount',1)">+</button></div>
      <p class="p3-note">${L('كل لمسة على العادة تزيد واحدًا، وتُحتسب منجزة عند بلوغ الهدف.', 'Each tap adds one; it counts as done when you reach the goal.')}</p>`
      : `<button type="button" class="p3-lockrow" onclick="afaqCloseTopSheet(); afaqOpenPaywall('goal')">${L('مثل 8 أكواب أو 20 دقيقة أو 10 صفحات، مع عدّاد في الرئيسية', 'Like 8 cups, 20 minutes or 10 pages, with a counter on home')}</button>`}
    <div class="btn-row"><button class="btn btn-outline" onclick="afaqCloseTopSheet()">${L('إلغاء', 'Cancel')}</button><button class="btn btn-primary" onclick="afaqP3SaveSched()">${L('حفظ', 'Save')}</button></div>`;
}
function openSchedule(id){
  draftId = id; draft = JSON.parse(JSON.stringify(sched(id)));
  const sh = window.afaqOpenSheet(`<div id="p3SchedBody">${schedBody()}</div>`); sh.classList.add('p3-sheet');
}
window.afaqP3Schedule = openSchedule;
window.afaqP3Draft = function(field, v, v2){
  if(!draft) return;
  if(field === 'tod' && v === 'prayer' && !isPro() && prayerLinksUsed() >= 1){ afaqCloseTopSheet(); paywall('prayer'); return; }
  if(field === 'prayer'){ draft.prayer = { p: v, off: (draft.prayer && draft.prayer.off) || 15 }; }
  else if(field === 'poff'){ draft.prayer = { p: (draft.prayer && draft.prayer.p) || 'fajr', off: v }; }
  else if(field === 'remind'){ draft.remind = /^\d{2}:\d{2}$/.test(v) ? v : ''; }
  else if(field === 'remindPrayer'){ draft.remindPrayer = !draft.remindPrayer; }
  else if(field === 'mamount' || field === 'mskip'){ draft.modes = draft.modes || {}; const cur = draft.modes[v2] || {};
    if(field === 'mskip') cur.skip = !cur.skip;
    else { const base = draft.goal && draft.goal.amount > 1 ? draft.goal.amount : 1; const start = cur.amount || (['tired','busy','exam'].includes(v2) ? Math.max(1, Math.round(base / 4)) : base); cur.amount = Math.max(1, Math.min(999, start + v)); }
    draft.modes[v2] = cur; }
  if(field === 'freq') draft.freq = v;
  else if(field === 'times') draft.times = Math.max(1, Math.min(7, (draft.times || 3) + v));
  else if(field === 'day'){ const i = draft.days.indexOf(v); if(i >= 0) draft.days.splice(i, 1); else draft.days.push(v); }
  else if(field === 'tod'){ draft.tod = v; if(v === 'prayer' && !draft.prayer) draft.prayer = { p: 'fajr', off: 15 }; }
  else if(field === 'amount'){ const a = Math.max(1, Math.min(999, ((draft.goal && draft.goal.amount) || 1) + v)); draft.goal = { amount: a, unit: (draft.goal && draft.goal.unit) || (AR() ? 'مرة' : 'times') }; }
  else if(field === 'unit'){ draft.goal = { amount: (draft.goal && draft.goal.amount) || 1, unit: v }; }
  haptic('tap'); const b = document.getElementById('p3SchedBody'); if(b) b.innerHTML = schedBody();
};
window.afaqP3SaveSched = function(){
  if(draft?.remind||draft?.remindPrayer)window.AfaqAndroid?.requestNotificationPermission?.();
  if(!draft) return;
  if(draft.freq === 'days' && !draft.days.length) draft.freq = 'daily';
  if(draft.goal && draft.goal.amount <= 1) draft.goal = null;
  const ri = document.getElementById('p3Remind'); if(ri && draft.tod !== 'prayer') draft.remind = /^\d{2}:\d{2}$/.test(ri.value) ? ri.value : '';
  setSched(draftId, draft); draft = null; afaqCloseTopSheet(); showToast(L('حُفظت الجدولة ✓', 'Schedule saved ✓')); haptic('success');
  refreshAll();
};

/* ---------- coach ---------- */
function coach(){
  const sel = selected(); const ws = weekStart(today()); const lws = addDays(ws, -7);
  const span = (from, n) => { let d = 0, m = 0; sel.forEach(id => { for(let i = 0; i < n; i++){ const k = addDays(from, i); if(k > today()) break; const st = status(id, k); if(st === 'done') d++; else if(st === 'missed') m++; } }); return d + m ? Math.round(d / (d + m) * 100) : null; };
  const daysSoFar = Math.min(7, Math.round((fromKey(today()) - fromKey(ws)) / 86400000) + 1);
  const pct = span(ws, daysSoFar), last = span(lws, 7);
  let tip = null;
  const stats = sel.map(id => ({ id, s: sched(id), r28: rate(id, 28), r21: rate(id, 21), w: rate(id, 42, isWork), o: rate(id, 42, k => !isWork(k)) }));
  for(const x of stats){ if(x.s.freq !== 'daily') continue; if(x.w.done + x.w.missed >= 6 && x.o.done + x.o.missed >= 3 && x.w.pct !== null && x.o.pct !== null){
      const goal=x.s.goal, mode=x.o.pct>x.w.pct?'work':'off';
      if(Math.abs(x.o.pct-x.w.pct)>=30 && goal?.amount>1&&!x.s.modes?.[mode]){
        const amount=Math.max(1,Math.ceil(goal.amount/2));
        const on=mode==='work'?L('أيام الدوام','work days'):L('أيام الإجازة','days off');
        tip={id:x.id,kind:'lighter',mode,amount,text:L(
          `نسبة إنجاز «${label(x.id)}» في الدوام ${x.w.pct}% وفي الإجازة ${x.o.pct}%. هل نخفّض الهدف في ${on} من ${goal.amount} إلى ${amount} ${goal.unit} مع إبقائه كما هو في بقية الأيام؟`,
          `You complete ${label(x.id)} on ${x.w.pct}% of work days and ${x.o.pct}% of days off. Reduce the target from ${goal.amount} to ${amount} ${goal.unit} on ${on} only?`)};
        break;
      }
      if(x.o.pct - x.w.pct >= 30){ tip = { id: x.id, kind: 'off', text: L(`تنجز "${label(x.id)}" في الإجازة بنسبة ${x.o.pct}% وفي أيام الدوام بنسبة ${x.w.pct}% فقط. هل تجعلها لأيام الإجازة؟`, `You do "${label(x.id)}" ${x.o.pct}% on days off and only ${x.w.pct}% on work days. Move it to days off?`) }; break; }
      if(x.w.pct - x.o.pct >= 30){ tip = { id: x.id, kind: 'work', text: L(`"${label(x.id)}" منتظمة في أيام الدوام (${x.w.pct}%) وتتراجع في الإجازة (${x.o.pct}%). هل تجعلها لأيام الدوام؟`, `"${label(x.id)}" works on work days (${x.w.pct}%) and slips on days off (${x.o.pct}%). Keep it for work days?`) }; break; } } }
  if(!tip) for(const x of stats){ if(x.s.freq === 'daily' && x.r28.pct !== null && x.r28.done + x.r28.missed >= 10 && x.r28.pct < 45){ tip = { id: x.id, kind: 'weekly', text: L(`تؤدي "${label(x.id)}" في ${x.r28.pct}% من الأيام. اجعل هدفها 3 مرات في الأسبوع بدل كل يوم، فتصبح السلسلة أسهل.`, `"${label(x.id)}" happens on ${x.r28.pct}% of days. Make it 3 times a week instead of daily, and your streak gets easier.`) }; break; } }
  if(!tip) for(const x of stats){ if(x.r21.pct !== null && x.r21.pct >= 90 && x.r21.done >= 12){ tip = { id: x.id, kind: 'grow', text: L(`أصبحت "${label(x.id)}" ثابتة لديك (${x.r21.pct}% في آخر 3 أسابيع). حان وقت رفع الهدف أو بدء تحدٍّ جديد.`, `"${label(x.id)}" is solid (${x.r21.pct}% over 3 weeks). Time to raise the goal or start a new challenge.`) }; break; } }
  let risk = null; const dow = fromKey(today()).getDay();
  for(const id of sel){ const st = streak(id); if(st < 3 || doneOn(id, today()) || !isDue(id, today())) continue; const wr = weekdayRates(id, 56); const valid = wr.map((v, i) => [v, i]).filter(x => x[0] !== null); if(valid.length < 3) continue;
    const worst = valid.sort((a, b) => a[0] - b[0])[0]; if(worst[1] === dow && worst[0] < 70){ risk = { id, n: st, text: L(`سلسلة "${label(id)}" (${st}) معرّضة للانقطاع اليوم: ${dowName(dow)} هو اليوم الذي تفوتك فيه غالبًا.`, `Your "${label(id)}" streak (${st}) is at risk today: ${dowName(dow)} is when you usually miss it.`) }; break; } }
  return { pct, last, tip, risk, week: ws };
}
function coachCard(){
  const pro = isPro();
  const data=getData(K.HABIT_PROG,{});
  if(!selected().some(id=>Object.values(data[id]?.days||{}).some(Boolean)))return '';
  if(!pro)return '';
  const c = coach();
  const delta = c.pct !== null && c.last !== null ? c.pct - c.last : null;
  const dismissed = getData(KS.COACH, {}).dismissed === c.week + ':' + (c.tip ? c.tip.id + c.tip.kind : '');
  const head = `<div class="p3-coach-top"><div><small>${L('مدربك الأسبوعي', 'Your weekly coach')}</small><b>${c.pct === null ? '—' : c.pct + '%'}</b></div>
    <span>${delta === null ? L('سجّل عاداتك وستظهر أرقامك هنا', 'Log habits and your numbers appear here') : delta === 0 ? L('مثل الأسبوع الماضي', 'Same as last week') : (delta > 0 ? '▲ ' : '▼ ') + Math.abs(delta) + L(' نقطة عن الأسبوع الماضي', ' pts vs last week')}</span></div>`;
  const prev=getData(KS.COACH,{}).previous;
  const undo=prev&&JSON.stringify(sched(prev.id))===JSON.stringify(prev.applied);
  return `<div class="card p3-coach on" id="p3CoachCard">${head}
    ${undo?`<button class="p3-link" onclick="afaqUndoCoach()">${L('تراجع عن تخفيف الهدف','Undo lighter target')}</button>`:''}
    ${c.risk ? `<div class="p3-risk" role="note">${esc(c.risk.text)}</div>` : ''}
    ${c.tip && !dismissed ? `<p class="p3-tip">${esc(c.tip.text)}</p><div class="btn-row">${c.tip.kind === 'grow' ? `<button class="btn btn-primary" onclick="afaqP3Schedule('${esc(c.tip.id)}')">${L('عدّل الهدف', 'Adjust goal')}</button>` : `<button class="btn btn-primary" onclick="afaqP3ApplyTip()">${L('طبّق الاقتراح', 'Apply')}</button>`}<button class="btn btn-outline" onclick="afaqP3DismissTip()">${L('ليس هذا الأسبوع', 'Not this week')}</button></div>`
      : `<p class="p3-tip muted">${c.pct === null ? L('سجّل عاداتك هذا الأسبوع ليظهر لك أول تحليل.', 'Log your habits this week for your first analysis.') : L('لا يوجد اقتراح جديد هذا الأسبوع. واصل على الإيقاع نفسه.', 'No new suggestion this week. Keep your rhythm.')}</p>`}
    <button class="p3-link" onclick="go('habit-stats')">${L('التحليل الكامل ›', 'Full analysis ›')}</button></div>`;
}
window.afaqUndoCoach=()=>{
  const saved=getData(KS.COACH,{}),prev=saved.previous;
  if(!prev||JSON.stringify(sched(prev.id))!==JSON.stringify(prev.applied))return;
  setSched(prev.id,prev.s);delete saved.previous;setData(KS.COACH,saved);
  window.AFAQ_P4?.syncAlarms();refreshAll();
};
window.afaqP3ApplyTip = function(){
  const c = coach(); if(!c.tip||!isPro()) return; const s = sched(c.tip.id);
  if(c.tip.kind==='lighter'){
    s.modes={...s.modes,[c.tip.mode]:{amount:c.tip.amount}};
    setData(KS.COACH,{dismissed:c.week+':'+c.tip.id+'lighter',previous:{id:c.tip.id,s:sched(c.tip.id),applied:s}});
  }
  if(c.tip.kind === 'weekly'){ s.freq = 'weekly'; s.times = 3; } else if(c.tip.kind === 'off') s.freq = 'off'; else if(c.tip.kind === 'work') s.freq = 'work';
  setSched(c.tip.id, s); window.AFAQ_P4?.syncAlarms(); showToast(L('تم ✓ عُدّلت الجدولة', 'Done ✓ schedule updated')); haptic('success'); refreshAll();
};
window.afaqP3DismissTip = function(){ const c = coach(); setData(KS.COACH, { dismissed: c.week + ':' + (c.tip ? c.tip.id + c.tip.kind : '') }); refreshAll(); };

/* ---------- challenges (original Arabic content) ---------- */
const CH = [
  { id: 'start7', days: 7, free: true, ar: ['أسبوع البداية', 'سبع خطوات صغيرة تبني عادة الالتزام نفسها.'], en: ['Starter week', 'Seven small steps that build the habit of showing up.'],
    steps: [['اختر عادة واحدة فقط، واكتب في جملة لماذا تهمّك.', 'Pick one habit only, and write in one line why it matters.'], ['أدّها بأصغر صورة ممكنة: تكفي دقيقتان.', 'Do the tiniest version: two minutes is enough.'], ['اربطها بشيء تفعله كل يوم، كأن تكون بعد القهوة.', 'Attach it to something daily, like after coffee.'], ['جهّز مكانها من الليلة السابقة: الكتاب بجانب السرير، والقارورة على المكتب.', 'Set it up the night before: book by the bed, bottle on the desk.'], ['إن نسيتها أمس، فأدّها اليوم دون لوم نفسك.', 'If you missed yesterday, just do it today, no guilt.'], ['زد عليها دقيقة واحدة فقط.', 'Add one single minute.'], ['راجع أسبوعك: ما الذي ساعدك وما الذي عطّلك؟ اكتبه.', 'Look back at your week: what helped and what got in the way?']] },
  { id: 'calm21', days: 21, ar: ['صباح هادئ', 'أول نصف ساعة من يومك لك، لا للجوال.'], en: ['Calm morning', 'The first half hour of your day is yours, not your phone\'s.'],
    weeks: [['أسبوع الهدوء', 'Week of quiet'], ['أسبوع النية', 'Week of intention'], ['أسبوع الثبات', 'Week of steadiness']],
    steps: [['قبل أن تفتح الجوال، اشرب كوب ماء.', 'Before opening your phone, drink a glass of water.'], ['افتح النافذة وخذ 5 أنفاس عميقة.', 'Open the window and take 5 deep breaths.'], ['اكتب شيئًا واحدًا تريد إنجازه اليوم.', 'Write one thing you want to get done today.'], ['رتّب سريرك، فهو أول إنجاز صغير.', 'Make your bed: your first small win.'], ['10 دقائق دون أي شاشة.', '10 minutes without any screen.'], ['تمدّد دقيقتين وأنت واقف.', 'Stretch for two minutes standing up.'], ['اذكر شيئًا تحمد الله عليه هذا الصباح.', 'Name one thing you\'re grateful for this morning.']] },
  { id: 'read30', days: 30, ar: ['قراءة 10 صفحات', 'كتاب كامل خلال شهر، عشر صفحات يوميًا.'], en: ['10 pages a day', 'A whole book in a month, ten pages a day.'],
    weeks: [['أسبوع البداية', 'Getting started'], ['أسبوع التعوّد', 'Getting used to it'], ['أسبوع العمق', 'Going deeper'], ['أسبوع الختام', 'Finishing strong']],
    steps: [['اختر وقتًا ثابتًا للقراءة واضبط له تذكيرًا.', 'Pick a fixed reading time and set a reminder.'], ['اقرأ 10 صفحات واكتب جملة علقت في ذهنك.', 'Read 10 pages and write down one line that stuck.'], ['اقرأ في مكان ليس فيه جوال بجانبك.', 'Read somewhere with no phone next to you.'], ['لخّص ما قرأته أمس في ثلاث كلمات.', 'Sum up yesterday\'s pages in three words.'], ['اقرأ 10 صفحات قبل النوم بدل التصفح.', 'Read 10 pages before bed instead of scrolling.'], ['حدّث أحدًا عن فكرة من الكتاب.', 'Tell someone about one idea from the book.'], ['اقرأ 12 صفحة اليوم، فهو تحدٍّ صغير.', 'Read 12 pages today, a small stretch.']] },
  { id: 'sleep21', days: 21, ar: ['نوم مبكر', 'قدّم نومك ربع ساعة كل أسبوع حتى تصل إلى هدفك.'], en: ['Earlier sleep', 'Move bedtime 15 minutes earlier each week.'],
    weeks: [['أسبوع ربع الساعة', 'The first 15 minutes'], ['أسبوع نصف الساعة', 'Half an hour'], ['أسبوع الإيقاع', 'Finding the rhythm']],
    steps: [['حدد وقت نومك الجديد واكتبه.', 'Set your new bedtime and write it down.'], ['خفّف الإضاءة قبل النوم بنصف ساعة.', 'Dim the lights half an hour before bed.'], ['لا كافيين بعد العصر اليوم.', 'No caffeine after mid-afternoon today.'], ['اشحن الجوال بعيدًا عن السرير.', 'Charge your phone away from the bed.'], ['جهّز ملابس الغد قبل النوم.', 'Lay out tomorrow\'s clothes before bed.'], ['اقرأ أو استمع إلى شيء هادئ 10 دقائق.', 'Read or listen to something calm for 10 minutes.'], ['استيقظ في الوقت نفسه حتى لو نمت متأخرًا.', 'Wake at the same time even if you slept late.']] },
  { id: 'phone21', days: 21, ar: ['ساعة بلا جوال قبل النوم', 'نوم أعمق وذهن أهدأ.'], en: ['No phone the last hour', 'Deeper sleep and a quieter mind.'],
    weeks: [['أسبوع ربع الساعة', 'Start with 15 minutes'], ['أسبوع نصف الساعة', 'Half an hour'], ['أسبوع الساعة الكاملة', 'The full hour']],
    steps: [['فعّل وضع عدم الإزعاج قبل النوم.', 'Turn on Do Not Disturb before bed.'], ['اختر بديلًا: كتابًا، أو دفترًا، أو حديثًا مع أهلك.', 'Pick a swap: a book, a notebook, or time with family.'], ['ضع الجوال خارج الغرفة الليلة.', 'Leave the phone outside the room tonight.'], ['اكتب 3 أشياء حدثت اليوم.', 'Write down 3 things that happened today.'], ['جهّز منبهًا عاديًا إن احتجت.', 'Use a regular alarm clock if you need one.'], ['لاحظ كيف نمت وسجّل ذلك صباحًا.', 'Notice how you slept and note it in the morning.'], ['زد ربع ساعة على وقتك دون جوال.', 'Add 15 minutes to your phone-free time.']] },
  { id: 'walk30', days: 30, ar: ['مشي يومي', 'من 10 دقائق إلى 30 دقيقة خلال شهر.'], en: ['Daily walk', 'From 10 to 30 minutes over a month.'],
    weeks: [['10 دقائق', '10 minutes'], ['15 دقيقة', '15 minutes'], ['20 دقيقة', '20 minutes'], ['30 دقيقة', '30 minutes']],
    steps: [['امشِ بعد أكبر وجبة اليوم.', 'Walk after your biggest meal today.'], ['جرّب طريقًا جديدًا.', 'Try a new route.'], ['امشِ وأنت تتصل بشخص تحبه.', 'Walk while calling someone you love.'], ['امشِ بخطوة أسرع آخر 3 دقائق.', 'Walk faster for the last 3 minutes.'], ['اصعد الدرج بدل المصعد اليوم.', 'Take the stairs instead of the lift today.'], ['امشِ دون سماعات ولاحظ ما حولك.', 'Walk without earphones and notice your surroundings.'], ['اصطحب أحدًا معك في مشيك.', 'Take someone along on your walk.']] },
  { id: 'thanks21', days: 21, ar: ['امتنان يومي', 'جملة واحدة كل يوم تغيّر نظرتك إلى الأسبوع كله.'], en: ['Daily gratitude', 'One line a day that changes how your week feels.'],
    weeks: [['أشياء صغيرة', 'Small things'], ['من حولك', 'People around you'], ['نفسك', 'Yourself']],
    steps: [['اكتب شيئًا صغيرًا أسعدك اليوم.', 'Write one small thing that made you smile today.'], ['اشكر أحدًا بكلمة أو رسالة.', 'Thank someone with a word or a message.'], ['تذكّر أمرًا صعبًا مرّ بسلام.', 'Remember something hard that turned out fine.'], ['اكتب شيئًا تحبه في مكانك.', 'Write something you like about where you live.'], ['اكتب مهارة لديك تفتخر بها.', 'Write a skill you\'re proud of.'], ['شارك امتنانك مع شخص قريب.', 'Share your gratitude with someone close.'], ['اقرأ ما كتبته هذا الأسبوع.', 'Read back what you wrote this week.']] },
  { id: 'water21', days: 21, ar: ['ماء كافٍ', '8 أكواب كل يوم دون أن تشعر.'], en: ['Enough water', '8 cups a day without thinking about it.'],
    weeks: [['أسبوع البداية', 'Starting out'], ['أسبوع التوزيع', 'Spreading it out'], ['أسبوع التلقائية', 'On autopilot']],
    steps: [['اشرب كوبًا فور استيقاظك.', 'Drink a cup as soon as you wake up.'], ['ضع قارورة أمامك طوال اليوم.', 'Keep a bottle in front of you all day.'], ['كوب قبل كل وجبة.', 'A cup before every meal.'], ['أضف شرائح ليمون أو نعناع.', 'Add lemon slices or mint.'], ['سجّل كل كوب في آفاق.', 'Log every cup in Afaq.'], ['كوب بعد كل صلاة.', 'A cup after every prayer.'], ['أنهِ 8 أكواب قبل المغرب.', 'Finish 8 cups before sunset.']] }
];
window.AFAQ_CHALLENGES = CH;
function chState(){ return getData(KS.CH, { active: null, finished: [] }); }
function chDay(a){ return Math.round((fromKey(today()) - fromKey(a.start)) / 86400000) + 1; }
function chT(c, i){ return AR() ? c.ar[i] : c.en[i]; }
function chStep(c, day){ const s = c.steps[(day - 1) % c.steps.length]; return AR() ? s[0] : s[1]; }
function chWeek(c, day){ if(!c.weeks) return ''; const w = c.weeks[Math.min(c.weeks.length - 1, Math.floor((day - 1) / 7))]; return AR() ? w[0] : w[1]; }
function activeCh(){ const st = chState(); if(!st.active) return null; const c = CH.find(x => x.id === st.active.id); if(!c) return null; return { c, a: st.active, day: Math.min(c.days, chDay(st.active)) }; }
window.afaqP3StartCh = function(id){
  const c = CH.find(x => x.id === id); if(!c) return;
  if(!c.free && !isPro()){ paywall('challenge'); return; }
  const st = chState(); st.active = { id, start: today(), done: {} }; setData(KS.CH, st); haptic('success');
  showToast(L(`بدأ تحدي "${c.ar[0]}" ✓`, `Started "${c.en[0]}" ✓`)); renderChallenges(); refreshAll();
};
window.afaqP3ChDone = function(){
  const x = activeCh(); if(!x) return; const st = chState(); const d = x.day;
  if(st.active.done[d]) return;
  st.active.done[d] = true; rewardOnce('ch:' + x.c.id + ':' + st.active.start + ':' + d, 10);
  const doneN = Object.keys(st.active.done).length;
  if(d >= x.c.days){ st.finished = (st.finished || []).concat([{ id: x.c.id, end: today(), done: doneN }]); st.active = null; setData(KS.CH, st);
    if(window.afaqConfetti) window.afaqConfetti(140); showToast(L(`🎉 أنهيت التحدي! ${doneN} من ${x.c.days} يومًا`, `🎉 Challenge complete! ${doneN} of ${x.c.days} days`)); }
  else { setData(KS.CH, st); if(window.afaqConfetti) window.afaqConfetti(50); showToast(L('خطوة اليوم ✓ +10', 'Today\'s step ✓ +10')); }
  haptic('success'); renderChallenges(); refreshAll();
};
window.afaqP3ChQuit = async function(){
  const ok = await afaqConfirm(L('إيقاف التحدي؟', 'Stop the challenge?'), L('سيُمسح تقدمك في هذا التحدي، ولن تتأثر عاداتك.', 'Progress in this challenge is cleared; your habits are not affected.'), L('أوقفه', 'Stop'), true);
  if(!ok) return; const st = chState(); st.active = null; setData(KS.CH, st); renderChallenges(); refreshAll();
};
function dots(c, a, day){ return Array.from({ length: c.days }, (_, i) => `<i class="${a.done[i + 1] ? 'd' : i + 1 === day ? 't' : i + 1 < day ? 'm' : ''}"></i>`).join(''); }
function chActiveHtml(x, compact){
  const doneToday = !!x.a.done[x.day];
  return `<div class="p3-ch-hero">${sunSvg()}<div class="p3-ch-txt"><small>${L(`تحدي ${x.c.days} يومًا`, `${x.c.days}-day challenge`)}${chWeek(x.c, x.day) ? ' · ' + esc(chWeek(x.c, x.day)) : ''}</small><b>${esc(chT(x.c, 0))}</b><span>${L(`اليوم ${x.day} من ${x.c.days}`, `Day ${x.day} of ${x.c.days}`)}</span></div></div>
    <div class="p3-dots" style="grid-template-columns:repeat(${Math.min(x.c.days, 15)},minmax(0,1fr))">${dots(x.c, x.a, x.day)}</div>
    <div class="p3-ch-step"><small>${L('خطوة اليوم', 'Today\'s step')}</small><p>${esc(chStep(x.c, x.day))}</p></div>
    <button class="btn ${doneToday ? 'btn-outline' : 'btn-primary'} p3-ch-btn" ${doneToday ? 'disabled' : ''} onclick="afaqP3ChDone()">${doneToday ? L('أنجزتها اليوم ✓', 'Done today ✓') : L('أنجزتها', 'I did it')}</button>
    ${compact ? `<button class="p3-link light" onclick="go('pro-challenges')">${L('كل التحديات ›', 'All challenges ›')}</button>` : ''}`;
}
function sunSvg(){ return `<svg class="p3-sun" viewBox="0 0 160 120" aria-hidden="true"><circle cx="60" cy="70" r="46" fill="#3E6A5E"/><circle cx="60" cy="70" r="28" fill="#D6A262"/><path d="M0 96 C40 86 80 104 160 92 L160 120 L0 120 Z" fill="#244038"/></svg>`; }
function renderChallenges(){
  const wrap = document.getElementById('p3ChWrap'); if(!wrap) return;
  const x = activeCh(); const st = chState(); const pro = isPro();
  wrap.innerHTML = `${x ? `<div class="card p3-ch-card">${chActiveHtml(x)}<button class="p3-link light" onclick="afaqP3ChQuit()">${L('إيقاف التحدي', 'Stop challenge')}</button></div>`
      : `<p class="hero-sub">${L('اختر تحديًا، وستظهر لك كل يوم خطوة واحدة مكتوبة بالعربية.', 'Pick a challenge and get one step each day.')}</p>`}
    <div class="section-heading">${L('ابدأ تحديًا', 'Start a challenge')}</div>
    ${CH.map(c => { const locked = !c.free && !pro; const fin = (st.finished || []).filter(f => f.id === c.id).length;
      return `<button type="button" class="p3-ch-row" onclick="${x && x.c.id === c.id ? '' : `afaqP3StartCh('${c.id}')`}">
        <span class="p3-ch-len">${c.days}</span><span class="p3-ch-info"><b>${esc(chT(c, 0))}</b><small>${esc(chT(c, 1))}</small></span>
        <span class="pro-badge ${c.free ? 'free' : ''}">${x && x.c.id === c.id ? L('جارٍ', 'Active') : fin ? '✓ ' + fin : c.free ? L('مجاني', 'Free') : locked ? L('برو', 'Pro') : L('برو', 'Pro')}</span></button>`; }).join('')}`;
}

/* ---------- stats screen ---------- */
let statsId = null;
function heatHtml(id, weeks){
  const cells = heat(id, weeks);
  return `<div class="p3-heat" dir="ltr" style="grid-template-columns:repeat(${weeks},minmax(0,1fr))">${cells.map(c => `<i class="${c.st === 'done' && isPartial(id, c.k) ? 'done partial' : c.st}" title="${c.k}"></i>`).join('')}</div>`;
}
function bars(vals, labels, hi){
  return vals.map((v, i) => `<div class="p3-bar"><span>${labels[i]}</span><div><i style="width:${v === null ? 0 : v}%" class="${hi === i ? 'hi' : ''}"></i></div><b>${v === null ? '—' : v + '%'}</b></div>`).join('');
}
function renderStats(){
  const wrap = document.getElementById('p3StatsWrap'); if(!wrap) return;
  const sel = selected(); if(!statsId || !sel.includes(statsId)) statsId = sel[0];
  if(!statsId){ wrap.innerHTML = `<p class="hero-sub">${L('اختر عاداتك أولًا من لوحة العادات.', 'Pick your habits first on the habit board.')}</p>`; return; }
  if(!sel.some(id=>firstDay(id))){
    wrap.innerHTML=`<div class="card"><p>${L('أنجز عادتك الأولى اليوم لتبدأ متابعة انتظامك.','Complete your first habit today to start tracking consistency.')}</p><button class="btn btn-primary" onclick="goTab('home')">${L('العودة إلى خطتي','Back to my plan')}</button></div>`;
    return;
  }
  const id = statsId, pro = isPro(), s = sched(id);
  const str = strength(id), cur = streak(id), best = bestStreak(id), r30 = rate(id, 30);
  const wr = weekdayRates(id, 91); const order = [6, 0, 1, 2, 3, 4, 5]; const wrO = order.map(i => wr[i]);
  const valid = wrO.map((v, i) => [v, i]).filter(x => x[0] !== null); const hi = valid.length ? valid.sort((a, b) => b[0] - a[0])[0][1] : -1;
  const trend = weeklyTrend(id, 8); const corr = correlation(sel);
  const R = 34, C = 2 * Math.PI * R;
  const wk = s.freq === 'weekly', len = n => !AR() ? n + (wk ? ' wk' : ' d') : n === 0 ? '0' : n === 1 ? (wk ? 'أسبوع واحد' : 'يوم واحد') : n === 2 ? (wk ? 'أسبوعان' : 'يومان') : n + ' ' + (n % 100 >= 3 && n % 100 <= 10 ? (wk ? 'أسابيع' : 'أيام') : (wk ? 'أسبوعًا' : 'يومًا'));
  const deep = `<div class="card"><h3>${L('آخر 6 أشهر', 'Last 6 months')}</h3>${heatHtml(id, 26)}
      <div class="p3-legend"><i class="done"></i>${L('منجز', 'Done')}<i class="done partial"></i>${L('مخفف', 'Light')}<i class="missed"></i>${L('فاتت', 'Missed')}<i class="rest"></i>${L('غير مطلوبة', 'Not due')}</div></div>
    <div class="card"><h3>${L('أي يوم أقوى لك؟', 'Your strongest day')}</h3>${bars(wrO, order.map(d => dowName(d, true)), hi)}</div>
    <div class="card"><h3>${L('آخر 8 أسابيع', 'Last 8 weeks')}</h3><div class="p3-trend">${trend.map(v => `<div><i style="height:${v === null ? 4 : Math.max(4, v)}%"></i></div>`).join('')}</div></div>
    ${corr ? `<div class="card p3-corr"><small>${L('ارتباط بين عاداتك', 'A link between your habits')}</small><p>${L(`في الأيام التي تؤدي فيها "${esc(label(corr.a))}"، تنجز "${esc(label(corr.b))}" أكثر بنسبة ${corr.diff}%.`, `On days you do "${esc(label(corr.a))}", you do "${esc(label(corr.b))}" ${corr.diff}% more.`)}</p></div>` : ''}
    <button class="btn btn-primary p3-wide" onclick="afaqP3ShareReport()">${L('شارك تقرير الشهر', 'Share monthly report')}</button>`;
  wrap.innerHTML = `<div class="p3-habit-chips">${sel.map(h => `<button type="button" class="p3-chip${h === id ? ' on' : ''}" aria-pressed="${h === id}" onclick="afaqP3StatsPick('${esc(h)}')">${esc(label(h))}</button>`).join('')}</div>
    <div class="card p3-kpi-card"><div class="p3-ring"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="${R}" fill="none" stroke="var(--border)" stroke-width="8"/><circle cx="40" cy="40" r="${R}" fill="none" stroke="var(--primary)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - str / 100)}" transform="rotate(-90 40 40)"/></svg><b>${str}</b></div>
      <div class="p3-kpis"><div><small>${L('قوة العادة', 'Habit strength')}</small><b>${str}/100</b></div><div><small>${L('السلسلة الحالية', 'Current streak')}</small><b>${len(cur)}</b></div><div><small>${L('أطول سلسلة', 'Best streak')}</small><b>${len(best)}</b></div><div><small>${L('آخر 30 يومًا', 'Last 30 days')}</small><b>${r30.pct === null ? '—' : r30.pct + '%'}</b></div></div></div>
    <div class="p3-schedrow"><span>${ic('calendar')} ${esc(freqText(s))} · ${esc(TOD()[s.tod] || '')}${s.goal && s.goal.amount > 1 ? ' · ' + s.goal.amount + ' ' + esc(s.goal.unit) : ''}</span><button class="p3-link" onclick="afaqP3Schedule('${esc(id)}')">${L('عدّل', 'Edit')}</button></div>
    ${pro ? deep : `<div class="p3-locked"><div class="p3-blurwrap" aria-hidden="true">${deep}</div><div class="p3-lockcta"><b>${L('تحليلك الكامل جاهز', 'Your full analysis is ready')}</b><p>${L('خريطة 6 أشهر، وأقوى أيامك، واتجاهك، والارتباط بين عاداتك، من بياناتك أنت.', '6-month map, your strongest days, your trend and links between habits, from your own data.')}</p><button class="btn btn-primary" onclick="afaqOpenPaywall('stats')">${L('افتحه مع برو', 'Unlock with Pro')}</button></div></div>`}`;
}
window.afaqP3StatsPick = function(id){ statsId = id; haptic('tap'); renderStats(); };
window.afaqP3ShareReport = function(){
  const sel = selected(); const month = new Date().toLocaleDateString(AR() ? 'ar-EG-u-nu-latn' : 'en-US', { month: 'long' });
  const lines = sel.map(id => { const r = rate(id, 30); return `• ${label(id)}: ${r.pct === null ? '—' : r.pct + '%'} · ${L('قوة', 'strength')} ${strength(id)}`; });
  const text = `${L('تقريري في آفاق', 'My Afaq report')} · ${month}\n${lines.join('\n')}\n${L('تطبيق آفاق | تطوير الحياة', 'Afaq | Life Development')}`;
  if(has('shareText')) bridge().shareText(text); else if(navigator.clipboard) navigator.clipboard.writeText(text).then(() => showToast(L('نُسخ التقرير ✓', 'Report copied ✓')));
};

/* ---------- home ---------- */
let enhancing = false;
function tapHabit(id, el){
  const t = today();
  if(hasGoal(id)){
    const g = goalFor(id, t); let q = qtyGet(id, t);
    if(doneOn(id, t) && q >= g.amount){ qtySet(id, t, 0); setDone(id, t, false); haptic('tap'); }
    else { q = Math.min(g.amount, q + 1); qtySet(id, t, q); if(q >= g.amount){ setDone(id, t, true); haptic('success'); if(window.afaqConfetti) window.afaqConfetti(40); } else haptic('tap'); }
  } else {
    const on = !doneOn(id, t); setDone(id, t, on); haptic(on ? 'success' : 'tap');
  }
  window.renderHome();
  if(doneOn(id,t)) window.dispatchEvent(new CustomEvent('afaq:done',{detail:id}));
}
window.afaqP3Tap = function(id, el){ tapHabit(id, el); };
function habitTile(id){
  const t = today(), done = doneOn(id, t), st = streak(id), goal = hasGoal(id), g = goal ? goalFor(id, t) : null;
  const q = goal ? qtyGet(id, t) : 0; const mode = dayMode(t);
  const sub = goal ? `${q}/${g.amount} ${esc(g.unit)}` : mode === 'tired' && !done ? L('نسخة مخففة اليوم', 'Light version today') : st ? '🔥 ' + st : L('سجّل اليوم', 'Tap to log');
  return `<div class="v2-habit ${done ? 'done' : ''}" data-habit="${esc(id)}" onclick="afaqP3Tap(this.dataset.habit, this)">
    <div class="hc">${done ? '<svg class="icon" viewBox="0 0 24 24"><polyline points="5,12.5 10,17 19,7.5"/></svg>' : ic(iconOf(id))}</div>
    <div class="hn">${esc(label(id))}</div><div class="hs">${sub}</div>${goal ? `<div class="p3-qbar"><i style="width:${Math.round(q / g.amount * 100)}%"></i></div>` : ''}</div>`;
}
function enhanceHome(){
  const scr = document.getElementById('screen-home'); if(!scr || enhancing) return;
  const box = scr.querySelector('.v2-habits'); if(!box || box.dataset.p3) return;
  enhancing = true;
  try{
    const t = today(); const sel = selected(); const tods = TOD();
    const due = sel.filter(id => isDue(id, t)), notDue = sel.filter(id => !isDue(id, t));
    const P4 = window.AFAQ_P4; const pt = P4 && P4.prayerToday ? P4.prayerToday() : null;
    const anchor = id => { const sc = sched(id); if(sc.tod === 'prayer' && pt && sc.prayer){ return { key: 'p_' + sc.prayer.p, min: pt[sc.prayer.p] + (sc.prayer.off || 0), base: pt[sc.prayer.p], p: sc.prayer.p }; }
      const tod = sc.tod === 'prayer' ? 'any' : (sc.tod || 'any'); const m = { morning: 480, noon: 780, evening: 1140, any: 1500 }[tod] || 1500; return { key: tod, min: m }; };
    const gmap = {}; due.forEach(id => { const a = anchor(id); (gmap[a.key] = gmap[a.key] || { key: a.key, min: a.min, base: a.base, p: a.p, ids: [] }); gmap[a.key].min = Math.min(gmap[a.key].min, a.min); gmap[a.key].ids.push(id); });
    const groups = Object.values(gmap).sort((a, b) => a.min - b.min);
    const glabel = g => g.p ? `${esc(P4.prayerName(g.p))} · ${P4.fmt(g.base)}` : esc(tods[g.key] || tods.any);
    const addTile = `<div class="v2-habit add" onclick="go('habit')"><div class="hc">${ic('grid4')}</div><div class="hn">${L('عدّل عاداتك', 'Edit habits')}</div><div class="hs">${isPro() ? L('بلا حدود', 'unlimited') : L('حتى 5', 'up to 5')}</div></div>`;
    const grouped = groups.length > 1 || !!(groups[0] && groups[0].key !== 'any');
    const html = grouped ? groups.map(x => `<div class="p3-tod">${glabel(x)}</div>${x.ids.map(habitTile).join('')}`).join('') + addTile : due.map(habitTile).join('') + addTile;
    box.innerHTML = html; box.dataset.p3 = '1'; box.classList.toggle('p3-grouped', grouped);
    if(notDue.length){ const n = document.createElement('div'); n.className = 'p3-notdue'; n.textContent = L('غير مطلوبة اليوم: ', 'Not due today: ') + notDue.map(label).join('، '); box.after(n); }
    const today2 = scr.querySelector('.v2-today');
    if(today2 && !document.getElementById('p3CoachCard')) today2.insertAdjacentHTML('afterend', coachCard());
    if(window.AFAQ_P4 && window.AFAQ_P4.homeExtras) window.AFAQ_P4.homeExtras(scr);
    const x = activeCh();
    const secT = scr.querySelector('.v2-section-title');
    if(x && secT && !document.getElementById('p3HomeCh')) secT.insertAdjacentHTML('beforebegin', `<div class="card p3-ch-card" id="p3HomeCh">${chActiveHtml(x, true)}</div>`);
    syncWidget();
  } finally { enhancing = false; }
}
function syncWidget(){
  if(!has('updateHabitsWidget')) return;
  const t = today(); const rows=getData(P+'hz_rows',5);
  const items = selected().filter(id => isDue(id, t)).map(id => ({ id, rows, label: label(id), done: doneOn(id, t), goal:goalFor(id,t)?.amount||1,qty:qtyGet(id,t) }));
  // الودجة ترسم قوس اليوم نفسه، فنرسل موعد كل عادة وحدود اليوم
  try{ const p=window.SKY?.planFor(t); if(p) items.forEach(x => { const i=p.items.find(y => y.id===x.id); x.at=i?((Math.round(i.min)%1440)+1440)%1440:-1; x.wake=p.w.wake%1440; x.sleep=p.w.sleep%1440; }); }catch(e){}
  if(items.length>rows)items.sort((a,b)=>Number(a.done)-Number(b.done));
  try{ bridge().updateHabitsWidget(JSON.stringify(items), L('عاداتك اليوم', "Today's habits")); }catch(e){}
}
function applyWidgetQueue(){
  if(!has('takeHabitsWidgetQueue')) return false;
  const q = (() => { try{ return JSON.parse(bridge().takeHabitsWidgetQueue()); }catch(e){ return []; } })();
  if(has("takeReminderGoals")){ try{q.push(...JSON.parse(bridge().takeReminderGoals()));}catch(e){} }
  if(!Array.isArray(q) || !q.length) return false;
  q.forEach(x => { if(x && typeof x.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.date || '')) { if(Number.isInteger(x.qty))qtySet(x.id,x.date,x.qty);setDone(x.id, x.date, !!x.done); } });
  return true;
}

/* ---------- habit board: schedule buttons ---------- */
function enhanceBoard(){
  const sel = selected();
  document.querySelectorAll('#habitBoardWrap .habit-board-row').forEach((row, i) => {
    const id = sel[i]; if(!id || row.querySelector('.p3-gear')) return;
    const lbl = row.querySelector('.hb-label'); if(!lbl) return;
    lbl.insertAdjacentHTML('beforeend', `<button type="button" class="p3-gear" aria-label="${L('جدولة العادة', 'Schedule habit')}" onclick="event.stopPropagation(); afaqP3Schedule('${esc(id)}')"><small>${esc(freqText(sched(id)))}</small> ${ic('calendar')}</button>`);
  });
}

/* ---------- themes ---------- */
const THEMES = [['sage', 'ميرمية', 'Sage', '#3E6A5E'], ['sand', 'رمل', 'Sand', '#B27A3D'], ['sea', 'بحر', 'Sea', '#2F6B8A'], ['night', 'ليل', 'Night', '#3B4A6B'], ['rose', 'ورد', 'Rose', '#A65A6E'], ['olive', 'زيتون', 'Olive', '#66703A']];
function applyTheme(){ const t = getData(KS.THEME, 'sage'); if(isPro() && t !== 'sage') document.documentElement.dataset.proTheme = t; else delete document.documentElement.dataset.proTheme; }
window.afaqP3Theme = function(t){ if(!isPro()){ paywall('themes'); return; } setData(KS.THEME, t); applyTheme(); haptic('tap'); enhanceSettings(); };
function enhanceSettings(){
  const scr = document.getElementById('screen-settings'); if(!scr) return;
  let card = document.getElementById('p3ThemeCard');
  if(!card){ card = document.createElement('div'); card.id = 'p3ThemeCard'; card.className = 'card'; const pc = document.getElementById('proCard'); if(pc) pc.after(card); else { const h = scr.querySelector('.hero-title'); if(h) h.after(card); else scr.prepend(card); } }
  const cur = getData(KS.THEME, 'sage'); const pro = isPro();
  card.innerHTML = `<h3>${L('ثيم الألوان', 'Color theme')}${pro ? '' : ' <b class="pro-badge">' + L('برو', 'Pro') + '</b>'}</h3>
    <div class="p3-swatches">${THEMES.map(([id, ar, en, c]) => `<button type="button" class="p3-sw${pro && cur === id ? ' on' : ''}" style="background:${c}" aria-label="${AR() ? ar : en}" aria-pressed="${pro && cur === id}" onclick="afaqP3Theme('${id}')"></button>`).join('')}</div>
    ${has('pinHabitsWidget') ? `<div class="settings-row p3-widgetrow"><p style="margin:0">${L('أداة "عاداتك اليوم" على الشاشة الرئيسية', '"Today\'s habits" home-screen widget')}</p><button class="btn btn-outline btn-sm" onclick="afaqP3PinWidget()">${L('أضفها', 'Add')}</button></div>` : ''}`;
}
window.afaqP3PinWidget = function(){
  const ok = has('pinHabitsWidget') && bridge().pinHabitsWidget();
  if(!ok){ showToast(L('اضغط مطولًا على الشاشة الرئيسية ← الأدوات ← آفاق ← عاداتك اليوم', 'Long-press your home screen → Widgets → Afaq → Today\'s habits')); if(has('openWidgetPicker')) bridge().openWidgetPicker('habits'); }
};

/* ---------- Pro hub on tools & insights ---------- */
function hubHtml(){
  const pro = isPro();
  return `<div class="card p3-hub" id="p3Hub">    <div class="p3-hub-grid">
      <button type="button" onclick="go('habit-stats')">${ic('trending')}<b>${L('تحليلات العادات', 'Habit analytics')}</b><small>${L('قوة كل عادة وأقوى أيامك', 'Strength and your best days')}</small></button>
      <button type="button" onclick="go('pro-challenges')">${ic('flag')}<b>${L('التحديات', 'Challenges')}</b><small>${L('خطوة بالعربية كل يوم', 'One step a day')}</small></button>
    </div></div>`;
}
function enhanceHubs(){
  ['screen-tools'].forEach(sid => {
    const scr = document.getElementById(sid); if(!scr) return;
    const old=scr.querySelector('#p3Hub');
    if(old?.dataset.locale===currentLang())return;
    if(old)old.remove();
    const target = sid === 'screen-tools' ? scr.querySelector('.hero-sub') : (document.getElementById('v2InsightsWrap') || scr.firstElementChild);
    if(!target) return;
    target.insertAdjacentHTML(sid==='screen-tools'?'afterend':'afterbegin',hubHtml());
    scr.querySelector('#p3Hub').dataset.locale=currentLang();
  });
}

/* ---------- screens ---------- */
function ensureScreens(){
  const nav = document.getElementById('bottomNav'); if(!nav) return;
  if(!document.getElementById('screen-habit-stats')){ const s = document.createElement('div'); s.className = 'screen'; s.id = 'screen-habit-stats'; s.innerHTML = `<h1 class="hero-title">${L('تحليلات العادات', 'Habit analytics')}</h1><div id="p3StatsWrap"></div>`; nav.before(s); }
  if(!document.getElementById('screen-pro-challenges')){ const s = document.createElement('div'); s.className = 'screen'; s.id = 'screen-pro-challenges'; s.innerHTML = `<h1 class="hero-title">${L('التحديات', 'Challenges')}</h1><div id="p3ChWrap"></div>`; nav.before(s); }
  try{ SCREEN_TITLES.ar['habit-stats'] = 'تحليلات العادات'; SCREEN_TITLES.en['habit-stats'] = 'Habit analytics'; SCREEN_TITLES.ar['pro-challenges'] = 'التحديات'; SCREEN_TITLES.en['pro-challenges'] = 'Challenges'; }catch(e){}
}
function refreshAll(){
  applyTheme();
  const top = navStack[navStack.length - 1];
  if(top === 'home' && typeof window.renderHome === 'function') window.renderHome();
  if(top === 'habit-stats') renderStats();
  if(top === 'pro-challenges') renderChallenges();
  if(top === 'habit' && typeof window.renderHabitScreen === 'function') window.renderHabitScreen();
  if(document.getElementById('p3ThemeCard')) enhanceSettings();
  enhanceHubs(); syncWidget();
}
window.AFAQ_P3 = { dayMode, isWork, rotationKind, goalFor, isPartial, doneOn, label, selected, setDone, cached, bust, KM, sched, setSched, isDue, status, strength, streak, bestStreak, rate, weekdayRates, heat, coach, correlation, weekStart, CH, activeCh, refreshAll, heatHtml, freqText, syncWidget, qtyGet,
  paywallPreview: function(){ const id = selected()[0]; return id ? heatHtml(id, 12) : ''; } };

const _go = window.go;
window.go = go = function(name){ ensureScreens(); _go(name); if(name === 'habit-stats') renderStats(); if(name === 'pro-challenges') renderChallenges(); if(name === 'settings') enhanceSettings(); if(name === 'tools' || name === 'insights') enhanceHubs(); };
const _goTab = window.goTab;
window.goTab = goTab = function(tab){ _goTab(tab); if(tab === 'settings') enhanceSettings(); if(tab === 'tools' || tab === 'insights') enhanceHubs(); };
const _rh = window.renderHabitScreen;
window.renderHabitScreen = renderHabitScreen = function(){ _rh(); enhanceBoard(); };
const _onPro = window.afaqOnProState;
window.afaqOnProState = function(s){ _onPro(s); refreshAll(); };

function boot(){
  ensureScreens(); applyTheme();
  const home = document.getElementById('screen-home');
  if(home) new MutationObserver(() => { const b = home.querySelector('.v2-habits'); if(b && !b.dataset.p3) enhanceHome(); }).observe(home, { childList: true, subtree: false });
  if(applyWidgetQueue() && typeof window.renderHome === 'function' && navStack[navStack.length - 1] === 'home') window.renderHome(); else enhanceHome();
  enhanceHubs();
  document.addEventListener('visibilitychange', () => { if(!document.hidden){ if(applyWidgetQueue()) refreshAll(); else syncWidget(); } });
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 30)); else setTimeout(boot, 30);
})();
