/* ============================================================
   آفاق 2.0 — الواجهة التفاعلية والميزات الجديدة
   Loaded after the main inline script. Extends it without
   changing stored data, so v1.x users keep everything.
   ============================================================ */
(function(){
'use strict';

/* ---------- helpers ---------- */
const AR = () => currentLang() === 'ar';
const L = (ar, en) => AR() ? ar : en;
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => escapeHtml(s);
const bridge = () => window.AfaqAndroid || null;
const has = fn => { const b = bridge(); return !!(b && typeof b[fn] === 'function'); };
const V2 = {
  INTENT: P + 'v2_intent', CELEBRATED: P + 'v2_celebrated', BREATH_PATTERN: P + 'v2_breath_pattern',
  ENERGY: P + 'v2_energy', LAST_LEVEL: P + 'v2_last_level', SEEN_INTRO: P + 'v2_seen_intro'
};
window.AFAQ_V2 = { version: '2.0' };

function haptic(kind){
  try{
    if(has('haptic')){ bridge().haptic(kind || 'tap'); return; }
    if(navigator.vibrate) navigator.vibrate(kind === 'success' ? [12, 60, 18] : kind === 'heavy' ? 30 : 8);
  }catch(e){}
}
window.afaqHaptic = haptic;

function keyToDate(k){ const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
function weekdayShort(k){ return keyToDate(k).toLocaleDateString(AR() ? 'ar-EG' : 'en-US', { weekday: 'short' }); }
function countUp(el, to, ms){
  if(!el) return; const from = Number(el.dataset.v || 0); el.dataset.v = to;
  if(from === to || window.matchMedia('(prefers-reduced-motion: reduce)').matches){ el.textContent = to; return; }
  const t0 = performance.now();
  (function step(t){ const p = Math.min(1, (t - t0) / (ms || 900)); const e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (to - from) * e); if(p < 1) requestAnimationFrame(step); })(t0);
}
function habitDone(hId, k){ const p = getData(K.HABIT_PROG, {}); return !!(p[hId] && p[hId].days && p[hId].days[k]); }
function habitStreak(hId){
  const p = getData(K.HABIT_PROG, {}); const days = (p[hId] && p[hId].days) || {};
  const flex = getData(P + 'flex_days', {});
  let n = 0, start = days[todayKey()] ? 0 : 1;
  for(let i = start; i < 400; i++){
    const k = dateKeyOffset(i);
    if(days[k]) n++;
    else if(flex[k] === 'off') continue;      // يوم الإجازة ما بيكسر السلسلة
    else break;
  }
  return n;
}
window.afaqHabitStreak = habitStreak;

/* ---------- today's plan ---------- */
function todayPlan(){
  const t = todayKey();
  const sel = getData(K.HABITS_SEL, ['water', 'reading']).filter(id=>!window.AFAQ_P3||AFAQ_P3.isDue(id,t));
  const habitsDone = sel.filter(h => habitDone(h, t)).length;
  const water = getData(K.WATER, { date: t, cups: 0 }); const cups = water.date === t ? (water.cups || 0) : 0;
  const focus = (getData(P + 'focus_log', {})[t] || 0) > 0 || (getData(P + 'breath_log', {})[t] || 0) > 0;
  const reflect = getData(K.JOURNAL, []).some(x => x.date === t) || getData(K.GRATITUDE, []).some(x => x.date === t) || getData(K.REFLECTIONS, []).some(x => x.date === t);
  const items = [
    { id: 'mood', go: 'mood', icon: 'leaf', label: L('مزاجك', 'Mood'), done: !!getData(K.MOOD_HISTORY, {})[t] },
    { id: 'habits', go: 'habit', icon: 'check-circle', label: L('عادة', 'Habit'), done: habitsDone > 0, extra: habitsDone + '/' + sel.length },
    { id: 'water', go: 'water', icon: 'droplet', label: L('ماء', 'Water'), done: cups >= 8, extra: cups + '/8' },
    { id: 'calm', go: 'breathing', icon: 'bubbles', label: L('هدوء', 'Calm'), done: focus },
    { id: 'write', go: 'gratitude', icon: 'pencil', label: L('تدوين', 'Write'), done: reflect }
  ];
  const done = items.filter(i => i.done).length;
  return { items, done, pct: Math.round(done / items.length * 100), habitsDone, cups, sel };
}
window.afaqTodayPlan = todayPlan;

function greeting(){
  const h = new Date().getHours();
  if(h < 5) return L('ليلة هادئة', 'Quiet night');
  if(h < 12) return L('صباح الخير', 'Good morning');
  if(h < 17) return L('نهارك سعيد', 'Good afternoon');
  return L('مساء الخير', 'Good evening');
}
function planHeadline(p){
  if(p.pct >= 100) return [L('يومك مكتمل! 🎉', 'Day complete! 🎉'), L('أنجزت كل خطواتك اليوم. استمتع بباقي يومك.', 'You did every step today. Enjoy the rest of your day.')];
  if(p.pct >= 60) return [L('اقتربت من الهدف', 'Almost there'), L('بقي ' + (5 - p.done) + ' خطوات صغيرة ويكتمل يومك.', (5 - p.done) + ' small steps left to complete your day.')];
  if(p.done > 0) return [L('بداية جميلة', 'Nice start'), L('كل خطوة صغيرة تقرّبك من نسختك الأفضل.', 'Every small step brings you closer.')];
  return [L('خطة اليوم', "Today's plan"), L('خمس خطوات صغيرة تبني يومًا متوازنًا. ابدأ بأسهلها.', 'Five small steps for a balanced day. Start with the easiest.')];
}

const MOOD_EMOJI = { happy: '😊', calm: '😌', excited: '🤩', grateful: '🙏', busy: '😤', unsure: '🤔', tired: '😴', anxious: '😟', sad: '😢', angry: '😠' };
const MOOD_SCORE = { happy: 5, excited: 5, grateful: 5, calm: 4, busy: 3, unsure: 3, tired: 2, anxious: 2, sad: 1, angry: 1 };
window.AFAQ_MOOD_EMOJI = MOOD_EMOJI;

/* ---------- HOME ---------- */
function renderHomeV2(){
  const lang = currentLang();
  const scr = document.getElementById('screen-home'); if(!scr) return;
  if(typeof afaqMarkDailyVisit === 'function') afaqMarkDailyVisit();
  const xp = getData(K.XP, 0); const { level, progress } = levelInfo(xp);
  const streak = (getData(K.STREAK, { count: 0 }).count) || 0;
  const checked = getData(K.CHECKIN, null) === todayKey();
  const p = todayPlan(); const [hTitle, hSub] = planHeadline(p);
  const pool = afaqHabitPool(lang);
  const tips = lang === 'ar' ? AR_DAILY_TIPS : EN_DAILY_TIPS; const tip = window.afaqTipOfDay ? window.afaqTipOfDay(tips) : tips[new Date().getDate() % tips.length];
  const intent = getData(V2.INTENT, {}); const myIntent = intent.date === todayKey() ? intent.text : '';
  const moodToday = getData(K.MOOD_HISTORY, {})[todayKey()];
  const flex = getData(P + 'flex_days', {});
  const log = getData(K.ACTIVITY_LOG, {});
  const R = 52, C = 2 * Math.PI * R;

  const week = Array.from({ length: 7 }, (_, i) => {
    const off = 6 - i, k = dateKeyOffset(off), n = log[k] || 0;
    const lv = n === 0 ? '' : n <= 2 ? 'l1' : n <= 5 ? 'l2' : 'l3';
    return `<div class="v2-wd ${off === 0 ? 'today' : ''} ${flex[k] === 'off' && !n ? 'off' : ''}"><div class="dot ${lv}">${Number(k.slice(8, 10))}</div>${weekdayShort(k)}</div>`;
  }).join('');

  const habits = p.sel.map(id => {
    const h = pool.find(x => x.id === id); if(!h) return '';
    const done = habitDone(id, todayKey()); const st = habitStreak(id);
    return `<div class="v2-habit ${done ? 'done' : ''}" data-habit="${esc(id)}" onclick="afaqV2ToggleHabit(this.dataset.habit, this)">
      <div class="hc">${done ? '<svg class="icon" viewBox="0 0 24 24"><polyline points="5,12.5 10,17 19,7.5"/></svg>' : ic(h.icon)}</div>
      <div class="hn">${esc(h.label)}</div><div class="hs">${st ? '🔥 ' + st : L('سجّل اليوم', 'Tap to log')}</div></div>`;
  }).join('') + `<div class="v2-habit add" onclick="go('habit')"><div class="hc">${ic('grid4')}</div><div class="hn">${L('عدّل عاداتك', 'Edit habits')}</div><div class="hs">${L('حتى 5', 'up to 5')}</div></div>`;

  const quickMoods = ['happy', 'calm', 'busy', 'tired', 'anxious'];
  const moodsPool = MOODS_DATA[lang];
  const moods = quickMoods.map(id => { const m = moodsPool.find(x => x.id === id); if(!m) return '';
    return `<div class="v2-mood ${moodToday === id ? 'sel' : ''}" onclick="afaqV2QuickMood('${id}')"><span class="em">${MOOD_EMOJI[id]}</span>${esc(m.label)}</div>`; }).join('');

  const focusMinToday = getData(P + 'focus_log', {})[todayKey()] || 0;
  const book = typeof afaqDailyBookPick === 'function' ? afaqDailyBookPick() : null;

  scr.innerHTML = `<div class="v2-home v2-stagger">
    <div class="v2-hello">
      <div><h1>${greeting()} ${new Date().getHours() >= 5 && new Date().getHours() < 18 ? '☀️' : '🌙'}</h1><div class="v2-date">${formatArabicDate()}</div></div>
      <div class="v2-level" onclick="go('achievements')" title="${L('المستوى', 'Level')}">
        <svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="24" fill="none" stroke="var(--border)" stroke-width="4"/><circle cx="28" cy="28" r="24" fill="none" stroke="var(--accent)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * 24}" stroke-dashoffset="${2 * Math.PI * 24 * (1 - progress / 100)}" style="transition:stroke-dashoffset 1s"/></svg>
        <div class="lv"><span id="heroLevel">${level}</span><small>${L('المستوى', 'LEVEL')}</small></div>
      </div>
    </div>
    <div class="v2-chips">
      <span class="v2-chip flame" onclick="go('stats')">${ic('flame')} <b id="heroStreak">${streak}</b> ${L('يوم متتالي', 'day streak')}</span>
      <span class="v2-chip" onclick="go('achievements')">${ic('star')} <b>${xp}</b> ${L('نقطة', 'XP')}</span>
      <span class="v2-chip ${checked ? 'done' : 'gold'}" id="checkinBtn" onclick="${checked ? '' : 'afaqV2Checkin()'}">${checked ? '✓ ' + L('سجّلت حضورك', 'Checked in') : '✨ ' + L('سجّل حضورك +20', 'Check in +20')}</span>
    </div>

    <div class="v2-today">
      <svg width="0" height="0" style="position:absolute"><defs><linearGradient id="v2GoldGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3D3A3"/><stop offset="1" stop-color="#D6A262"/></linearGradient></defs></svg>
      <div class="v2-today-top">
        <div class="v2-ring" ${p.done?'':'hidden style="display:none"'}><svg viewBox="0 0 118 118"><circle class="track" cx="59" cy="59" r="${R}" fill="none" stroke-width="11"/><circle class="bar" id="v2RingBar" cx="59" cy="59" r="${R}" fill="none" stroke-width="11" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>
          <div class="center"><div class="pct"><span id="v2Pct">0</span><small>%</small></div><div class="lbl">${p.done}/5 ${L('خطوات', 'steps')}</div></div></div>
        <div><h2>${hTitle}</h2><p>${p.done?hSub:L('اختر خطوة صغيرة أدناه لتبدأ يومك.', 'Choose one small step below to begin.')}</p></div>
      </div>
      <div class="v2-plan">${p.items.map(i => `<div class="v2-plan-item ${i.done ? 'done' : ''}" onclick="go('${i.go}')"><div class="pi">${ic(i.icon)}</div>${i.label}</div>`).join('')}</div>
    </div>

    <div class="card v2-intent">
      <div class="ii">${ic('target')}</div>
      <div class="it" id="v2IntentBox">${myIntent
        ? `<small>${L('نيّتي اليوم', "Today's intention")}</small><p>${esc(myIntent)}</p>`
        : `<small>${L('نيّتي اليوم', "Today's intention")}</small><input id="v2IntentInput" maxlength="90" placeholder="${L('ما أهم شيء تريد تحقيقه اليوم؟', 'What matters most today?')}" onkeydown="if(event.key==='Enter')afaqV2SaveIntent()">`}</div>
      <button class="ib" onclick="${myIntent ? 'afaqV2EditIntent()' : 'afaqV2SaveIntent()'}">${myIntent ? L('تعديل', 'Edit') : L('حفظ', 'Save')}</button>
    </div>

    <div class="v2-section-title"><h3>${L('عاداتك اليوم', "Today's habits")}</h3><a onclick="go('flex-week')">${L('أسبوعك بطريقتك ›', 'Your week ›')}</a></div>
    <div class="v2-habits">${habits}</div>

    <div class="card" style="padding:16px 14px; margin:0;">
      <div class="v2-section-title" style="margin:0 4px 10px;"><h3>${L('بماذا تشعر الآن؟', 'How do you feel?')}</h3><a onclick="go('mood')">${L('كل المشاعر ›', 'All moods ›')}</a></div>
      <div class="v2-moods">${moods}</div>
    </div>

    <div class="v2-duo">
      <div class="card v2-mini"><div class="mt"><span>💧 ${L('الماء', 'Water')}</span><span class="muted" onclick="go('water')" style="cursor:pointer">›</span></div>
        ${p.cups?`<div class="mv">${p.cups}<small>/8</small></div>`:`<div class="mv empty">${L('سجّل أول كوب','Log your first cup')}</div>`}
        <div class="v2-water">${Array.from({ length: 8 }, (_, i) => `<i class="${i < p.cups ? 'f' : ''}"></i>`).join('')}</div>
        <button class="v2-plus" onclick="afaqV2AddWater()">+1 ${L('كوب', 'cup')}</button></div>
      <div class="card v2-mini"><div class="mt"><span>🎯 ${L('التركيز', 'Focus')}</span><span class="muted" onclick="go('pomodoro')" style="cursor:pointer">›</span></div>
        ${focusMinToday?`<div class="mv">${focusMinToday}<small> ${L('دقيقة', 'min')}</small></div>`:`<div class="mv empty">${L('اختر مهمة','Pick a task')}</div>`}
        <div class="muted" style="font-size:11.5px; line-height:1.5;">${focusMinToday ? L('ممتاز، واصل على الإيقاع نفسه.', 'Great, keep the rhythm.') : L('جلسة من 25 دقيقة تُحدث فرقًا كبيرًا.', 'One 25-min session goes far.')}</div>
        <button class="v2-plus v2-focusbtn" onclick="go('pomodoro')">▶ ${L('ابدأ', 'Start')}</button></div>
    </div>

    <div class="card" style="padding:16px; margin:0;">
      <div class="v2-section-title" style="margin:0 2px 12px;"><h3>${L('أسبوعك', 'Your week')}</h3><a onclick="goTab('insights')">${L('التقدّم ›', 'Progress ›')}</a></div>
      <div class="v2-week">${week}</div>
    </div>

    <div class="card v2-tip" onclick="go('daily-tip')"><span class="qmark">“</span><p>${esc(tip)}</p>
      <div class="row"><span class="btn btn-outline btn-sm">${L('نصيحة جديدة', 'Another tip')}</span><span class="btn btn-outline btn-sm" onclick="event.stopPropagation(); afaqV2ShareText(${JSON.stringify(tip).replace(/"/g, '&quot;')})">${L('مشاركة', 'Share')}</span></div></div>

    ${book ? `<div class="card" onclick="afaqOpenDailyBook()" style="display:flex; gap:14px; align-items:center; cursor:pointer; margin:0;">
      <div class="quick-icon" style="margin:0; background:var(--gold-grad); color:#3A2A16; flex-shrink:0;">${ic('book-open')}</div>
      <div style="min-width:0;"><small class="muted" style="font-weight:700;">${L('كتاب اليوم', 'Book of the day')}</small><div style="font-weight:800; font-size:14.5px; margin-top:2px;">${esc(book.title)}</div><div class="muted" style="font-size:12px;">${esc(book.author || '')}</div></div></div>` : ''}

    <div class="card" id="homeTodosCard" style="margin:0;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <h3 style="margin:0;">${ic('list-check')} <span>${L('مهامك', 'Your tasks')}</span></h3>
        <button class="btn btn-outline btn-sm" onclick="go('todos')" style="font-size:11px;">${L('الكل', 'All')}</button>
      </div>
      <div class="add-item-row" style="margin-bottom:10px;">
        <input type="text" id="homeTodoInput" placeholder="${L('أضف مهمة سريعة...', 'Add a quick task...')}" onkeydown="if(event.key==='Enter')addHomeTodo()" style="font-size:13.5px; padding:11px;">
        <button class="btn btn-primary btn-sm" onclick="addHomeTodo()" style="font-size:12px;">${L('إضافة', 'Add')}</button>
      </div>
      <div id="homeTodosList" style="max-height:260px; overflow-y:auto;"></div>
    </div>
  </div>`;

  renderHomeTodos();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const bar = document.getElementById('v2RingBar'); if(bar) bar.style.strokeDashoffset = C * (1 - p.pct / 100);
    countUp(document.getElementById('v2Pct'), p.pct, 1100);
  }));
  if(p.pct >= 100){ const c = getData(V2.CELEBRATED, ''); if(c !== todayKey()){ setData(V2.CELEBRATED, todayKey()); setTimeout(() => { confetti(); haptic('success'); showToast(L('يومك مكتمل! أنت رائع 🎉', 'Day complete! You rock 🎉')); }, 700); } }
}

window.afaqV2ToggleHabit = function(id, el){
  const t = todayKey(); const prog = getData(K.HABIT_PROG, {});
  if(!prog[id]) prog[id] = { days: {} }; if(!prog[id].days) prog[id].days = {};
  const state = !prog[id].days[t]; prog[id].days[t] = state; setData(K.HABIT_PROG, prog);
  if(state){ rewardOnce('habit:' + id + ':' + t, 5); haptic('success'); if(el) burstAt(el); }
  else haptic('tap');
  renderHomeV2();
  if(state){ const n = [...document.querySelectorAll('.v2-habit[data-habit]')].find(x => x.dataset.habit === id); if(n) n.classList.add('v2-just'); }
};
window.afaqV2QuickMood = function(id){
  haptic('tap');
  const hist = getData(K.MOOD_HISTORY, {}); const first = !hist[todayKey()];
  hist[todayKey()] = id; setData(K.MOOD_HISTORY, hist); if(first) reward(5);
  const m = MOODS_DATA[currentLang()].find(x => x.id === id);
  const adv = m ? (Array.isArray(m.advice) ? m.advice[Math.floor(Math.random() * m.advice.length)] : m.advice) : '';
  renderHomeV2();
  openSheet(`<div class="v2-big-emoji">${MOOD_EMOJI[id] || '🙂'}</div><h3>${esc(m ? m.label : '')}</h3><p class="sub">${esc(adv || '')}</p>
    <p class="muted" style="text-align:center; font-weight:700; margin:0 0 6px;">${L('وطاقتك؟', 'And your energy?')}</p>${energyButtons()}
    <div class="btn-row"><button class="btn btn-primary" onclick="afaqCloseTopSheet()">${L('تمام', 'Done')}</button></div>`);
};
function energyButtons(){
  const e = getData(V2.ENERGY, {})[todayKey()] || 0;
  return `<div class="v2-energy">${[1, 2, 3, 4, 5].map(n => `<button class="${e === n ? 'on' : ''}" onclick="afaqV2SetEnergy(${n}, this)">${'⚡'.repeat(n > 3 ? 3 : n === 1 ? 1 : 2)}<br><small>${n}</small></button>`).join('')}</div>`;
}
window.afaqV2SetEnergy = function(n, btn){
  const e = getData(V2.ENERGY, {}); e[todayKey()] = n; setData(V2.ENERGY, e); haptic('tap');
  if(btn){ btn.parentNode.querySelectorAll('button').forEach(b => b.classList.remove('on')); btn.classList.add('on'); }
};
window.afaqV2AddWater = function(){
  const w = getData(K.WATER, { date: todayKey(), cups: 0 }); if(w.date !== todayKey()){ w.date = todayKey(); w.cups = 0; }
  if(w.cups >= 8){ showToast(L('وصلت إلى هدفك اليوم 💧', 'Daily goal reached 💧')); return; }
  triggerWaterCup((w.cups || 0) + 1); haptic('tap');
  if(navStack[navStack.length - 1] === 'home') renderHomeV2();
  if((w.cups || 0) + 1 === 8){ confetti(); haptic('success'); }
};
window.afaqV2SaveIntent = function(){
  const inp = document.getElementById('v2IntentInput'); const v = (inp && inp.value || '').trim();
  if(!v){ if(inp) inp.focus(); return; }
  const first = getData(V2.INTENT, {}).date !== todayKey();
  setData(V2.INTENT, { date: todayKey(), text: v }); if(first) reward(5); haptic('success');
  renderHomeV2();
};
window.afaqV2EditIntent = function(){
  const box = document.getElementById('v2IntentBox'); const cur = getData(V2.INTENT, {}).text || '';
  box.innerHTML = `<small>${L('نيّتي اليوم', "Today's intention")}</small><input id="v2IntentInput" maxlength="90" value="${esc(cur)}" onkeydown="if(event.key==='Enter')afaqV2SaveIntent()">`;
  const b = box.parentNode.querySelector('.ib'); b.textContent = L('حفظ', 'Save'); b.setAttribute('onclick', 'afaqV2SaveIntent()');
  const i = document.getElementById('v2IntentInput'); i.focus(); i.setSelectionRange(cur.length, cur.length);
};
window.afaqV2Checkin = function(){ doCheckin(); haptic('success'); confetti(40); renderHomeV2(); };
window.afaqV2ShareText = function(text){
  const t = text + '\n\n' + L('من تطبيق آفاق | تطوير الحياة 🌿', 'via Afaq | Life Development 🌿');
  if(has('shareText')){ bridge().shareText(t); return; }
  if(navigator.share){ navigator.share({ text: t }).catch(() => {}); }
  else { navigator.clipboard && navigator.clipboard.writeText(t); showToast('text_copied'); }
};
// Route the old share helpers through the native share sheet too
const _oldShareTip = window.shareTip;
window.shareTip = function(){ if(has('shareText') && currentTip){ afaqV2ShareText(currentTip); return; } _oldShareTip && _oldShareTip(); };
const _oldShareProgress = window.afaqShareProgress;
window.afaqShareProgress = function(){
  if(!has('shareText')){ _oldShareProgress && _oldShareProgress(); return; }
  const snap = afaqStatsSnapshot();
  bridge().shareText(L(`🌿 إنجازي في آفاق:\n🔥 ${snap.streak} يوم متتالي\n⭐ ${getData(K.XP, 0)} نقطة\n\nابدأ رحلتك مع آفاق | تطوير الحياة`, `🌿 My Afaq progress:\n🔥 ${snap.streak}-day streak\n⭐ ${getData(K.XP, 0)} XP\n\nStart your journey with Afaq`));
};

/* ---------- navigation: 4 tabs + quick add ---------- */
const TOP = ['home', 'insights', 'tools', 'settings'];
function buildNav(){
  const nav = document.getElementById('bottomNav'); if(!nav) return;
  nav.classList.add('v2-nav');
  const btn = (tab, icon, ar, en) => `<button class="nav-btn" data-tab="${tab}" onclick="goTab('${tab}')"><svg class="icon" viewBox="0 0 24 24"><use href="#i-${icon}"></use></svg><span>${L(ar, en)}</span></button>`;
  nav.innerHTML = `<div class="v2-nav-indicator" id="v2NavInd"></div>` +
    btn('home', 'home', 'الرئيسية', 'Home') + btn('insights', 'trending', 'تقدّمي', 'Progress') +
    `<button class="v2-fab" id="v2Fab" onclick="afaqV2QuickAdd()" aria-label="${L('إضافة سريعة', 'Quick add')}"><svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></button>` +
    btn('tools', 'compass', 'الأدوات', 'Tools') + btn('settings', 'gear', 'الإعدادات', 'Settings');
  updateNav();
}
function updateNav(){
  const tab = navStack[0];
  document.querySelectorAll('#bottomNav .nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  const a = document.querySelector('#bottomNav .nav-btn.active'); const ind = document.getElementById('v2NavInd'); const nav = document.getElementById('bottomNav');
  if(a && ind && nav){
    const nr = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
    const start = document.documentElement.dir === 'rtl' ? nr.right - r.right : r.left - nr.left;
    ind.style.insetInlineStart = start + 'px'; ind.style.width = r.width + 'px'; ind.style.opacity = r.width ? 1 : 0;
  }
}
window.afaqV2QuickAdd = function(){
  haptic('tap');
  const fab = document.getElementById('v2Fab'); if(fab) fab.classList.add('open');
  const item = (fn, icon, ar, en, i) => `<button style="animation-delay:${i * 40}ms" onclick="afaqCloseTopSheet(); ${fn}"><div class="qi">${ic(icon)}</div>${L(ar, en)}</button>`;
  openSheet(`<h3>${L('ماذا تريد أن تسجّل؟', 'What would you like to log?')}</h3><p class="sub">${L('تكفي خطوة واحدة صغيرة', 'One small step is enough')}</p>
    <div class="v2-qa">
      ${item("go('mood')", 'leaf', 'مزاجي', 'Mood', 0)}${item('afaqV2AddWater()', 'droplet', 'كوب ماء', 'Water', 1)}${item("go('habit')", 'check-circle', 'عادة', 'Habit', 2)}
      ${item("go('pomodoro')", 'stopwatch', 'تركيز', 'Focus', 3)}${item("go('breathing')", 'bubbles', 'تنفّس', 'Breathe', 4)}${item("go('gratitude')", 'flower', 'امتنان', 'Gratitude', 5)}
      ${item("go('journal')", 'notebook', 'مذكرة', 'Journal', 6)}${item("go('todos')", 'list-check', 'مهمة', 'Task', 7)}${item("go('flex-week')", 'calendar', 'أسبوعي', 'My week', 8)}
    </div>`, () => { const f = document.getElementById('v2Fab'); if(f) f.classList.remove('open'); });
};

const _showScreen = showScreen;
let lastDepth = 1;
window.showScreen = showScreen = function(name){
  _showScreen(name);
  const top = TOP.includes(name);
  document.getElementById('backBtn').style.display = top ? 'none' : 'flex';
  document.getElementById('bottomNav').style.display = top ? 'flex' : 'none';
  const scr = document.getElementById('screen-' + name);
  if(scr){ scr.classList.toggle('v2-back', navStack.length < lastDepth); scr.style.animation = 'none'; void scr.offsetWidth; scr.style.animation = ''; }
  lastDepth = navStack.length;
  if(name === 'insights'){ const t = document.getElementById('screenTitle'); if(t) t.textContent = L('تقدّمي', 'My Progress'); }
  updateNav();
};
const _goTab = goTab;
window.goTab = goTab = function(tab){
  if(tab === 'insights'){ navStack = ['insights']; showScreen('insights'); renderInsights(); return; }
  _goTab(tab);
  updateNav();
};
const _go = go;
window.go = go = function(name){
  _go(name);
  if(name === 'insights') renderInsights();
  if(name === 'mood') enhanceMood();
  if(name === 'breathing') enhanceBreathing();
  if(name === 'habit') enhanceHabitBoard();
  if(name === 'settings') enhanceSettings();
};
window.renderHome = renderHome = renderHomeV2;
// keep the header chips in sync when XP changes (the old function wrote into the old hero)
window.updateHeroStats = updateHeroStats = function(){
  const xp = getData(K.XP, 0); const { level } = levelInfo(xp);
  const lv = document.getElementById('heroLevel'); if(lv) lv.textContent = level;
  const st = document.getElementById('heroStreak'); if(st) st.textContent = (getData(K.STREAK, { count: 0 }).count) || 0;
};

/* ---------- bottom sheet ---------- */
const sheets = [];
function openSheet(html, onClose){
  const bd = document.createElement('div'); bd.className = 'v2-backdrop';
  const sh = document.createElement('div'); sh.className = 'v2-sheet'; sh.innerHTML = '<div class="grab"></div>' + html;
  document.body.appendChild(bd); document.body.appendChild(sh);
  const entry = { bd, sh, onClose }; sheets.push(entry);
  bd.onclick = () => afaqCloseTopSheet();
  let y0 = null;
  sh.addEventListener('touchstart', e => { if(sh.scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
  sh.addEventListener('touchmove', e => { if(y0 === null) return; const dy = e.touches[0].clientY - y0; if(dy > 0) sh.style.transform = `translateY(${dy}px)`; }, { passive: true });
  sh.addEventListener('touchend', e => { if(y0 === null) return; const dy = (e.changedTouches[0].clientY - y0); y0 = null; sh.style.transform = ''; if(dy > 90) afaqCloseTopSheet(); });
  requestAnimationFrame(() => { bd.classList.add('show'); sh.classList.add('show'); });
  return sh;
}
window.afaqOpenSheet = openSheet;
window.afaqCloseTopSheet = function(){
  const e = sheets.pop(); if(!e) return false;
  e.bd.classList.remove('show'); e.sh.classList.remove('show');
  setTimeout(() => { e.bd.remove(); e.sh.remove(); }, 420);
  if(e.onClose) try{ e.onClose(); }catch(x){}
  return true;
};
function confirmSheet(title, body, okLabel, danger){
  return new Promise(res => {
    let done = false; const finish = v => { if(done) return; done = true; res(v); };
    window.__v2Ok = () => { finish(true); afaqCloseTopSheet(); };
    openSheet(`<div class="v2-big-emoji">${danger ? '⚠️' : '✨'}</div><h3>${title}</h3><p class="sub">${body}</p>
      <div class="btn-row"><button class="btn btn-outline" onclick="afaqCloseTopSheet()">${L('إلغاء', 'Cancel')}</button>
      <button class="btn btn-primary" style="${danger ? 'background:var(--danger)' : ''}" onclick="__v2Ok()">${okLabel}</button></div>`, () => finish(false));
  });
}
window.afaqConfirm = confirmSheet;
window.clearAllData = async function(){
  const ok = await confirmSheet(L('مسح كل البيانات؟', 'Erase all data?'), L('ستُمسح عاداتك ومذكراتك ونقاطك من هذا الجهاز. ننصحك بأخذ نسخة احتياطية أولًا.', 'Your habits, notes and points will be erased from this device. Consider making a backup first.'), L('امسح', 'Erase'), true);
  if(!ok) return;
  Object.keys(localStorage).filter(k => k.startsWith(P)).forEach(k => localStorage.removeItem(k));
  if(has('cancelAllReminders')) bridge().cancelAllReminders();
  showToast(L('تم مسح البيانات', 'Data cleared')); setTimeout(() => location.reload(), 800);
};

/* ---------- celebrations ---------- */
function confetti(count){
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let cv = document.getElementById('v2Confetti');
  if(!cv){ cv = document.createElement('canvas'); cv.id = 'v2Confetti'; document.body.appendChild(cv); }
  const ctx = cv.getContext && cv.getContext('2d'); if(!ctx || !ctx.fillRect) return;
  const W = cv.width = innerWidth, H = cv.height = innerHeight; const cols = ['#D6A262', '#F3D3A3', '#3E6A5E', '#8FC3B2', '#E07A5F', '#FFFFFF'];
  const parts = Array.from({ length: count || 90 }, () => ({ x: W / 2 + (Math.random() - .5) * 80, y: H * .35, vx: (Math.random() - .5) * 11, vy: -Math.random() * 12 - 4, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[Math.floor(Math.random() * cols.length)], life: 0 }));
  const t0 = performance.now();
  (function frame(t){
    ctx.clearRect(0, 0, W, H);
    parts.forEach(p => { p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
    if(t - t0 < 2600) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
  })(t0);
}
window.afaqConfetti = confetti;
function burstAt(el){
  const r = el.getBoundingClientRect(); const n = document.createElement('div');
  n.style.cssText = `position:fixed;left:${r.left + r.width / 2}px;top:${r.top + 30}px;pointer-events:none;z-index:300`;
  for(let i = 0; i < 10; i++){ const s = document.createElement('i'); const a = (i / 10) * Math.PI * 2;
    s.style.cssText = `position:absolute;width:7px;height:7px;border-radius:50%;background:${i % 2 ? '#D6A262' : '#3E6A5E'};transition:transform .6s cubic-bezier(.22,1,.36,1),opacity .6s;`;
    n.appendChild(s); requestAnimationFrame(() => { s.style.transform = `translate(${Math.cos(a) * 44}px,${Math.sin(a) * 44}px) scale(.4)`; s.style.opacity = 0; }); }
  document.body.appendChild(n); setTimeout(() => n.remove(), 700);
}
// level-up celebration
const _addXP = addXP;
window.addXP = addXP = function(amount){
  const before = levelInfo(getData(K.XP, 0)).level; _addXP(amount); const after = levelInfo(getData(K.XP, 0)).level;
  if(after > before && after > getData(V2.LAST_LEVEL, 1)){
    setData(V2.LAST_LEVEL, after);
    setTimeout(() => { confetti(); haptic('success');
      openSheet(`<div class="v2-big-emoji">🏆</div><h3>${L('مستوى جديد!', 'Level up!')}</h3><p class="sub">${L('وصلت إلى المستوى ' + after + '. استمرارك يصنع الفرق.', 'You reached level ' + after + '. Your consistency is paying off.')}</p>
        <div class="btn-row"><button class="btn btn-outline" onclick="afaqCloseTopSheet(); afaqShareProgress()">${L('شارك', 'Share')}</button><button class="btn btn-primary" onclick="afaqCloseTopSheet()">${L('لنكمل', "Let's go")}</button></div>`); }, 350);
  }
};

/* ---------- touch feedback: ripple + haptic ---------- */
document.addEventListener('pointerdown', e => {
  const t = e.target.closest('.btn, .btn-chip, .tool-row, .nav-btn, .quick-card, .card[onclick], .v2-plan-item, .v2-qa button, .v2-mood, .hb-day, .fw-day, .fw-tick, .water-cup, .mood-item, .v2-chip');
  if(!t) return;
  if(getComputedStyle(t).position === 'static') t.classList.add('v2-ripple-host');
  else t.style.overflow = t.style.overflow || 'hidden';
  const r = t.getBoundingClientRect(); const d = Math.max(r.width, r.height) * 2.2;
  const s = document.createElement('span'); s.className = 'v2-ripple';
  s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  t.appendChild(s); setTimeout(() => s.remove(), 600);
}, { passive: true });
document.addEventListener('click', e => { if(e.target.closest('.hb-day, .fw-tick, .water-cup, .btn-chip, .nav-btn')) haptic('tap'); }, { passive: true });
window.addEventListener('scroll', () => { const tb = document.getElementById('topbar'); if(tb) tb.classList.toggle('v2-scrolled', scrollY > 8); }, { passive: true });

/* ---------- INSIGHTS (new tab) ---------- */
function ensureInsightsScreen(){
  if(document.getElementById('screen-insights')) return;
  const s = document.createElement('div'); s.className = 'screen'; s.id = 'screen-insights';
  s.innerHTML = '<div id="v2InsightsWrap"></div>';
  document.getElementById('bottomNav').before(s);
}
function moodScore(k){ const m = getData(K.MOOD_HISTORY, {})[k]; return m ? (MOOD_SCORE[m] || 3) : null; }
function renderInsights(){
  ensureInsightsScreen();
  const lang = currentLang(); const wrap = document.getElementById('v2InsightsWrap');
  const records=getData(K.HABIT_PROG,{});
  if(!Object.values(records).some(h=>Object.values(h.days||{}).some(Boolean))&&
     !Object.keys(getData(K.MOOD_HISTORY,{})).length&&!Object.keys(getData(P+'focus_log',{})).length){
    wrap.innerHTML='<div class="card"><h2>'+L('هنا تبدأ قصّة تقدّمك','Your progress starts here')+'</h2><p>'+L('سجّل عادة أو جلسة تركيز لنرسم صورة أسبوعك.','Log a habit or focus session to start your weekly view.')+'</p><button class="btn btn-primary" onclick="goTab(\'home\')">'+L('اختر خطوة اليوم','Choose a step')+'</button></div>';
    return;
  }
  const log = getData(K.ACTIVITY_LOG, {}); const visits = typeof afaqGetVisits === 'function' ? afaqGetVisits() : {};
  const focus = getData(P + 'focus_log', {}); const sel = getData(K.HABITS_SEL, ['water', 'reading']); const pool = afaqHabitPool(lang);
  const sumRange = (obj, a, b) => { let s = 0; for(let i = a; i < b; i++) s += (obj[dateKeyOffset(i)] || 0); return s; };
  const activeDays = (a, b) => { let s = 0; for(let i = a; i < b; i++){ const k = dateKeyOffset(i); if(log[k] || visits[k]) s++; } return s; };
  const habitRate = (a, b) => { let d = 0, t = 0; sel.forEach(h => { for(let i = a; i < b; i++){ const k=dateKeyOffset(i),status=window.AFAQ_P3?.status(h,k); if(status==='rest')continue; t++; if(habitDone(h,k)) d++; } }); return t ? Math.round(d / t * 100) : 0; };
  const moodAvg = (a, b) => { let s = 0, n = 0; for(let i = a; i < b; i++){ const v = moodScore(dateKeyOffset(i)); if(v){ s += v; n++; } } return n ? s / n : null; };
  const f7 = sumRange(focus, 0, 7), f7p = sumRange(focus, 7, 14); const hr = habitRate(0, 7), hrp = habitRate(7, 14);
  const ad = activeDays(0, 30); const m7 = moodAvg(0, 7), m7p = moodAvg(7, 14);
  const delta = (a, b, unit) => { if(b === null || a === null || b === 0 && a === 0) return ''; const d = Math.round(a - b); if(!d) return `<div class="d">${L('مثل الأسبوع الماضي', 'same as last week')}</div>`; return `<div class="d ${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d)}${unit || ''} ${L('عن الأسبوع الماضي', 'vs last week')}</div>`; };
  const moodEmoji = v => v === null ? '—' : v >= 4.5 ? '😊' : v >= 3.5 ? '😌' : v >= 2.5 ? '😐' : v >= 1.5 ? '😟' : '😢';

  // heatmap 15 weeks
  const weeks = 15, days = weeks * 7; const todayDow = new Date().getDay(); const pad = 6 - todayDow;
  let cells = ''; for(let i = days - 1 - pad; i >= -pad; i--){ if(i < 0){ cells += '<i style="visibility:hidden"></i>'; continue; } const k = dateKeyOffset(i); const n = (log[k] || 0) + (visits[k] ? 1 : 0); cells += `<i class="${n === 0 ? '' : n <= 2 ? 'h1' : n <= 5 ? 'h2' : 'h3'} ${i === 0 ? 't' : ''}" title="${k}"></i>`; }

  // mood line 30 days
  const pts = []; for(let i = 29; i >= 0; i--){ const v = moodScore(dateKeyOffset(i)); if(v) pts.push({ x: 29 - i, v }); }
  let moodSvg = `<div class="v2-empty">${L('سجّل مزاجك بضعة أيام، وسترى هنا كيف يتغيّر 🌱', 'Log your mood for a few days to see your trend here 🌱')}</div>`;
  if(pts.length >= 2){
    const W = 320, H = 120, X = x => 10 + x / 29 * (W - 20), Y = v => H - 12 - (v - 1) / 4 * (H - 30);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join(' ');
    const area = d + ` L${X(pts[pts.length - 1].x).toFixed(1)} ${H - 12} L${X(pts[0].x).toFixed(1)} ${H - 12} Z`;
    moodSvg = `<div class="v2-chart"><svg viewBox="0 0 ${W} ${H}" style="direction:ltr"><defs><linearGradient id="v2AreaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--primary)" stop-opacity=".28"/><stop offset="1" stop-color="var(--primary)" stop-opacity="0"/></linearGradient></defs>
      ${[1, 3, 5].map(v => `<line class="grid" x1="10" x2="${W - 10}" y1="${Y(v)}" y2="${Y(v)}" stroke-dasharray="3 4"/><text x="${W - 4}" y="${Y(v) + 3}" text-anchor="end">${v === 5 ? '😊' : v === 3 ? '😐' : '😢'}</text>`).join('')}
      <path class="area" d="${area}"/><path class="line" d="${d}"/>${pts.map(p => `<circle class="pt" cx="${X(p.x)}" cy="${Y(p.v)}" r="3.2"/>`).join('')}
      <text x="10" y="${H}">${L('قبل 30 يومًا', '30 days ago')}</text><text x="${W - 10}" y="${H}" text-anchor="end">${L('اليوم', 'Today')}</text></svg></div>`;
  }

  // focus bars by weekday this week
  const fb = Array.from({ length: 7 }, (_, i) => { const off = 6 - i, k = dateKeyOffset(off); return { k, v: focus[k] || 0, cur: off === 0 }; });
  const fmax = Math.max(25, ...fb.map(x => x.v));
  const bars = fb.map(b => `<div class="b ${b.cur ? 'cur' : ''}"><small>${b.v || ''}</small><span style="height:${Math.max(4, b.v / fmax * 80)}px"></span>${weekdayShort(b.k)}</div>`).join('');

  // per habit
  const habitsHtml = sel.map(id => { const h = pool.find(x => x.id === id); if(!h) return ''; let d = 0; for(let i = 0; i < 30; i++) if(habitDone(id, dateKeyOffset(i))) d++; const pct = Math.round(d / 30 * 100);
    return `<div class="v2-hrow"><div class="hi">${ic(h.icon, 'icon-sm')}</div><div class="hm"><b>${esc(h.label)}</b><small>🔥 ${habitStreak(id)} ${L('يوم', 'days')} · ${d}/30 ${L('يوم', 'days')}</small><div class="v2-bar"><span style="width:${pct}%"></span></div></div><div class="hp">${pct}%</div></div>`; }).join('');

  // insights sentences
  const ins = [];
  const dowCount = [0, 0, 0, 0, 0, 0, 0]; for(let i = 0; i < 56; i++){ const k = dateKeyOffset(i); dowCount[keyToDate(k).getDay()] += (log[k] || 0); }
  const best = dowCount.indexOf(Math.max(...dowCount));
  if(Math.max(...dowCount) > 3){ const nm = new Date(2024, 0, 7 + best).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { weekday: 'long' }); ins.push(['📅', L(`أكثر يوم تكون فيه نشيطًا هو ${nm}. خطّط لأصعب مهامك فيه.`, `Your most active day is ${nm}. Plan your hardest tasks for it.`)]); }
  // habit vs mood
  let withH = [], withoutH = []; for(let i = 0; i < 30; i++){ const k = dateKeyOffset(i), v = moodScore(k); if(!v) continue; (sel.some(h => habitDone(h, k)) ? withH : withoutH).push(v); }
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  if(withH.length >= 3 && withoutH.length >= 2 && avg(withH) - avg(withoutH) >= .4) ins.push(['🌿', L('في الأيام التي تنجز فيها عادة، يكون مزاجك أفضل بوضوح. واصل!', 'On days you complete a habit, your mood is clearly better. Keep going!')]);
  let withB = [], withoutB = []; const bl = getData(P + 'breath_log', {}); for(let i = 0; i < 30; i++){ const k = dateKeyOffset(i), v = moodScore(k); if(!v) continue; (bl[k] ? withB : withoutB).push(v); }
  if(withB.length >= 2 && withoutB.length >= 2 && avg(withB) - avg(withoutB) >= .4) ins.push(['🫁', L('تمارين التنفّس تُحدث فرقًا معك: مزاجك أهدأ في الأيام التي تتنفّس فيها.', 'Breathing helps you: your mood is calmer on days you breathe.')]);
  if(hr > hrp && hrp > 0) ins.push(['📈', L(`التزامك بالعادات زاد ${hr - hrp}% عن الأسبوع الماضي.`, `Your habit consistency is up ${hr - hrp}% from last week.`)]);
  const st = getData(K.STREAK, { count: 0, longest: 0 });
  if(st.count >= 3 && st.count >= (st.longest || 0)) ins.push(['🔥', L('أنت الآن في أطول سلسلة لك! لا تقطعها.', "You're on your longest streak ever! Don't break it.")]);
  if(!ins.length) ins.push(['✨', L('كلما استخدمت آفاق أكثر، ظهرت لك هنا ملاحظات ذكية عن نفسك.', 'The more you use Afaq, the smarter insights you will see here.')]);

  wrap.innerHTML = `<div class="v2-stagger" style="display:flex; flex-direction:column; gap:14px;">
    <div><h1 class="hero-title" style="margin-bottom:2px;">${L('تقدّمك', 'Your progress')}</h1><p class="hero-sub" style="margin:0;">${L('صورة واضحة عن أيامك الأخيرة', 'A clear picture of your recent days')}</p></div>
    <div class="v2-kpis">
      <div class="card v2-kpi"><div class="k">🔥 ${L('السلسلة', 'Streak')}</div><div class="v"><span data-cu="${st.count || 0}">0</span> <small>${L('يوم', 'days')}</small></div><div class="d muted">${L('الأطول', 'Best')}: ${st.longest || 0}</div></div>
      <div class="card v2-kpi"><div class="k">✅ ${L('العادات', 'Habits')}</div><div class="v"><span data-cu="${hr}">0</span><small>%</small></div>${delta(hr, hrp, '%')}</div>
      <div class="card v2-kpi"><div class="k">🎯 ${L('التركيز', 'Focus')}</div><div class="v"><span data-cu="${f7}">0</span> <small>${L('د', 'min')}</small></div>${delta(f7, f7p, L(' د', ' min'))}</div>
      <div class="card v2-kpi"><div class="k">${moodEmoji(m7)} ${L('المزاج', 'Mood')}</div><div class="v"><span data-cu="${ad}">0</span><small>/30</small></div><div class="d muted">${L('يوم نشاط في الشهر الأخير', 'active days this month')}</div></div>
    </div>
    <div class="card" style="margin:0;"><h3>💡 ${L('ملاحظات عنك', 'About you')}</h3>${ins.slice(0, 3).map(x => `<div class="v2-insight"><span class="e">${x[0]}</span><span>${x[1]}</span></div>`).join('')}</div>
    <div class="card" style="margin:0;"><h3>${ic('calendar')} ${L('خريطة نشاطك', 'Activity map')}</h3><div class="v2-heat">${cells}</div>
      <div class="v2-heat-legend">${L('أقل', 'Less')} <i style="background:color-mix(in srgb,var(--primary) 8%,transparent)"></i><i style="background:color-mix(in srgb,var(--primary) 30%,transparent)"></i><i style="background:color-mix(in srgb,var(--primary) 58%,transparent)"></i><i style="background:var(--primary)"></i> ${L('أكثر', 'More')}</div></div>
    <div class="card" style="margin:0;"><h3>${ic('leaf')} ${L('مزاجك في آخر 30 يومًا', 'Mood, last 30 days')}</h3>${moodSvg}</div>
    <div class="card" style="margin:0;"><h3>${ic('stopwatch')} ${L('دقائق التركيز هذا الأسبوع', 'Focus minutes this week')}</h3><div class="v2-bars">${bars}</div></div>
    <div class="card" style="margin:0;"><h3>${ic('check-circle')} ${L('عاداتك في آخر 30 يومًا', 'Habits, last 30 days')}</h3>${habitsHtml || `<div class="v2-empty">${L('اختر عاداتك من لوحة العادات', 'Pick habits on the habit board')}</div>`}</div>
    <div class="btn-row"><button class="btn btn-outline" onclick="go('achievements')">🏅 ${L('شاراتك', 'Badges')}</button><button class="btn btn-primary" onclick="afaqShareProgress()">${L('شارك تقدّمك', 'Share progress')}</button></div>
  </div>`;
  wrap.querySelectorAll('[data-cu]').forEach(el => countUp(el, Number(el.dataset.cu), 900));
}
window.renderInsights = renderInsights;

/* ---------- MOOD screen: emoji grid + energy ---------- */
function enhanceMood(){
  const grid = document.getElementById('moodGrid'); if(!grid) return;
  grid.classList.add('v2-mood-grid');
  const lang = currentLang(); const today = getData(K.MOOD_HISTORY, {})[todayKey()];
  grid.innerHTML = MOODS_DATA[lang].map(m => `<div class="mood-item ${today === m.id ? 'selected' : ''}" id="mood-${m.id}" onclick="selectMood('${m.id}'); afaqHaptic('tap');"><span class="em">${MOOD_EMOJI[m.id] || '🙂'}</span><span class="lbl">${esc(m.label)}</span></div>`).join('');
  let en = document.getElementById('v2EnergyCard');
  if(!en){ en = document.createElement('div'); en.className = 'card'; en.id = 'v2EnergyCard'; grid.after(en); }
  en.innerHTML = `<h3>⚡ ${L('مستوى طاقتك اليوم', "Today's energy")}</h3>${energyButtons()}`;
  const hw = document.getElementById('moodHistoryWrap');
  if(hw){ const hist = getData(K.MOOD_HISTORY, {});
    hw.innerHTML = `<p class="muted" style="margin:18px 0 8px;">${I18N_DICT[lang]['last_7_days']}</p><div class="v2-week">${Array.from({ length: 7 }, (_, i) => { const k = dateKeyOffset(6 - i); return `<div class="v2-wd ${i === 6 ? 'today' : ''}"><div class="dot" style="font-size:20px">${hist[k] ? (MOOD_EMOJI[hist[k]] || '•') : '·'}</div>${weekdayShort(k)}</div>`; }).join('')}</div>`; }
}
const _selectMood = selectMood;
window.selectMood = selectMood = function(id){ _selectMood(id); if(document.getElementById('moodGrid').classList.contains('v2-mood-grid')) enhanceMood(); };

/* ---------- BREATHING: patterns, countdown, progress ring ---------- */
const PATTERNS = {
  calm: { ar: 'هدوء', en: 'Calm', d: '4 · 4', ph: [['in', 4], ['out', 4]] },
  box: { ar: 'الصندوق', en: 'Box', d: '4 · 4 · 4 · 4', ph: [['in', 4], ['hold', 4], ['out', 4], ['hold', 4]] },
  relax: { ar: 'استرخاء 4-7-8', en: 'Relax 4-7-8', d: '4 · 7 · 8', ph: [['in', 4], ['hold', 7], ['out', 8]] },
  focus: { ar: 'تركيز', en: 'Focus', d: '5 · 5', ph: [['in', 5], ['out', 5]] }
};
function enhanceBreathing(){
  const chips = document.getElementById('breathDurationChips'); if(!chips) return;
  let pw = document.getElementById('v2BreathPatterns');
  if(!pw){ pw = document.createElement('div'); pw.id = 'v2BreathPatterns'; pw.className = 'v2-breath-patterns'; chips.before(pw); }
  const cur = getData(V2.BREATH_PATTERN, 'calm');
  pw.innerHTML = Object.entries(PATTERNS).map(([k, p]) => `<button class="${k === cur ? 'on' : ''}" onclick="afaqV2SetPattern('${k}')"><b>${AR() ? p.ar : p.en}</b><small>${p.d} ${L('ثواني', 'sec')}</small></button>`).join('');
  const outer = document.querySelector('.breathe-ring-outer');
  if(outer && !document.getElementById('v2BreathSvg')) outer.insertAdjacentHTML('afterbegin', `<svg class="v2-breath-svg" id="v2BreathSvg" viewBox="0 0 100 100"><circle class="t" cx="50" cy="50" r="46"/><circle class="p" id="v2BreathProg" cx="50" cy="50" r="46" stroke-dasharray="289" stroke-dashoffset="289"/></svg>`);
  let st = document.getElementById('v2BreathStats');
  const bl = getData(P + 'breath_log', {}); let total = 0; Object.values(bl).forEach(v => total += v);
  if(!st){ st = document.createElement('div'); st.id = 'v2BreathStats'; st.className = 'v2-breath-stats'; document.querySelector('.breathe-wrap').appendChild(st); }
  st.innerHTML = `<span>🫁 ${L('اليوم', 'Today')}: ${bl[todayKey()] || 0}</span><span>🌿 ${L('المجموع', 'Total')}: ${total}</span>`;
}
window.afaqV2SetPattern = function(k){ if(breathingActive) resetBreathingUI(); setData(V2.BREATH_PATTERN, k); haptic('tap'); enhanceBreathing(); };
window.resetBreathingUI = resetBreathingUI = function(){
  breathingActive = false;
  breathingTimers.forEach(t => { clearTimeout(t); clearInterval(t); }); breathingTimers = [];
  const c = document.getElementById('breathCircle'); if(c){ c.classList.remove('grow'); c.style.transitionDuration = ''; }
  const l = document.getElementById('breathLabel'); if(l) l.textContent = I18N_DICT[currentLang()]['ready'];
  const b = document.getElementById('breathBtn'); if(b) b.textContent = I18N_DICT[currentLang()]['start'];
  const pr = document.getElementById('v2BreathProg'); if(pr) pr.style.strokeDashoffset = 289;
};
window.toggleBreathing = toggleBreathing = function(){
  if(breathingActive){ resetBreathingUI(); return; }
  breathingActive = true; haptic('tap');
  const pat = PATTERNS[getData(V2.BREATH_PATTERN, 'calm')] || PATTERNS.calm;
  const circle = document.getElementById('breathCircle'), label = document.getElementById('breathLabel');
  document.getElementById('breathBtn').textContent = L('إيقاف', 'Stop');
  const names = { in: L('شهيق', 'Inhale'), out: L('زفير', 'Exhale'), hold: L('ثبّت', 'Hold') };
  const t0 = Date.now(), total = breathDurationSec * 1000; const pr = document.getElementById('v2BreathProg');
  let idx = 0;
  function phase(){
    if(!breathingActive) return;
    const [kind, sec] = pat.ph[idx % pat.ph.length]; idx++;
    circle.style.transitionDuration = sec + 's';
    if(kind === 'in') circle.classList.add('grow'); else if(kind === 'out') circle.classList.remove('grow');
    haptic(kind === 'hold' ? 'tap' : 'soft');
    let left = sec; label.innerHTML = `<span class="bc">${left}</span><span class="bp">${names[kind]}</span>`;
    const iv = setInterval(() => { left--; if(left > 0 && breathingActive) label.innerHTML = `<span class="bc">${left}</span><span class="bp">${names[kind]}</span>`; }, 1000);
    breathingTimers.push(iv);
    breathingTimers.push(setTimeout(() => { clearInterval(iv); phase(); }, sec * 1000));
  }
  phase();
  const prog = setInterval(() => { if(!breathingActive){ clearInterval(prog); return; } if(pr) pr.style.strokeDashoffset = 289 * (1 - Math.min(1, (Date.now() - t0) / total)); }, 250);
  breathingTimers.push(prog);
  breathingTimers.push(setTimeout(() => {
    resetBreathingUI(); reward(10);
    const bl = getData(P + 'breath_log', {}); bl[todayKey()] = (bl[todayKey()] || 0) + 1; setData(P + 'breath_log', bl);
    haptic('success'); confetti(50); enhanceBreathing();
    openSheet(`<div class="v2-big-emoji">🌿</div><h3>${L('أحسنت!', 'Well done!')}</h3><p class="sub">${L('أنهيت تمرين التنفّس. خذ لحظة واشعر بالهدوء (+10)', 'You finished your breathing session. Notice the calm (+10)')}</p><div class="btn-row"><button class="btn btn-primary" onclick="afaqCloseTopSheet()">${L('تمام', 'Done')}</button></div>`);
  }, total));
};

/* ---------- HABIT BOARD: streak badges ---------- */
function enhanceHabitBoard(){
  document.querySelectorAll('#habitBoardWrap .habit-board-row').forEach((row, i) => {
    const sel = getData(K.HABITS_SEL, ['water', 'reading'])[i]; if(!sel) return;
    const lbl = row.querySelector('.hb-label'); if(!lbl || lbl.querySelector('.v2-streak')) return;
    const s = habitStreak(sel); if(s) lbl.insertAdjacentHTML('beforeend', `<span class="v2-streak">🔥 ${s}</span>`);
  });
}
const _renderHabitScreen = renderHabitScreen;
window.renderHabitScreen = renderHabitScreen = function(){ _renderHabitScreen(); enhanceHabitBoard(); };

/* ---------- SETTINGS: backup & restore, native reminders ---------- */
function enhanceSettings(){
  const scr = document.getElementById('screen-settings'); if(!scr || document.getElementById('v2BackupCard')) return;
  const card = document.createElement('div'); card.className = 'card v2-backup'; card.id = 'v2BackupCard';
  card.innerHTML = `<h3>${ic('cloud')} <span>${L('نسخة احتياطية', 'Backup')}</span></h3><p class="muted">${L('احفظ كل بياناتك في ملف، واسترجعها إن غيّرت جوالك أو حذفت التطبيق.', 'Save all your data to a file, and restore it on a new phone or after reinstalling.')}</p>
    <div class="btn-row"><button class="btn btn-primary" onclick="afaqV2Export()">${L('حفظ نسخة', 'Back up')}</button><button class="btn btn-outline" onclick="afaqV2Import()">${L('استرجاع', 'Restore')}</button></div>
    <input type="file" id="v2ImportFile" accept="application/json,.json,text/plain" style="display:none" onchange="afaqV2ReadFile(this)">`;
  const anchor = [...scr.querySelectorAll('.card')].find(c => c.querySelector('[onclick="clearAllData()"]'));
  if(anchor) anchor.before(card); else scr.appendChild(card);
}
function collectBackup(){
  const data = {}; Object.keys(localStorage).filter(k => k.startsWith(P)).forEach(k => data[k] = localStorage.getItem(k));
  return JSON.stringify({ app: 'afaq-life', format: 1, version: '2.0', created: new Date().toISOString(), data });
}
window.afaqV2Export = function(){
  const json = collectBackup(); const name = 'afaq-backup-' + todayKey() + '.json';
  if(has('exportBackup')){ bridge().exportBackup(json, name); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000); showToast(L('تم حفظ النسخة ✓', 'Backup saved ✓'));
};
window.afaqOnBackupExported = function(ok){ showToast(ok ? L('تم حفظ النسخة الاحتياطية ✓', 'Backup saved ✓') : L('لم تُحفظ النسخة', 'Backup not saved')); if(ok) haptic('success'); };
window.afaqV2Import = function(){ if(has('importBackup')){ bridge().importBackup(); return; } document.getElementById('v2ImportFile').click(); };
window.afaqV2ReadFile = function(inp){ const f = inp.files && inp.files[0]; if(!f) return; const r = new FileReader(); r.onload = () => afaqOnBackupImported(String(r.result)); r.readAsText(f); inp.value = ''; };
window.afaqOnBackupImported = async function(text){
  let file, count;
  try{ file=JSON.parse(text); count=HorizonCore.validate(file).length; }
  catch(e){ showToast(L('النسخة فارغة أو غير صالحة. لم تتغيّر بياناتك.', 'Invalid or empty backup. No changes made.')); return; }
  const date = new Date(file.created);
  const stamp = Number.isFinite(date.getTime()) ? date.toLocaleDateString(AR()?'ar-AE':'en-US') : '';
  if(!await confirmSheet(L('استرجاع النسخة؟','Restore backup?'), L(
    'سيحلّ '+count+' سجلًا من النسخة '+stamp+' محل بيانات الجهاز. صدّر نسخة أولاً إن أردت الاحتفاظ بها.',
    count+' records from '+stamp+' will replace device data. Export a copy first to keep it.'
  ),L('استرجاع','Restore'),true))return;
  try{ HorizonCore.restore(localStorage,file); }
  catch(e){showToast(L('تعذّر الاسترجاع. تحقّق من المساحة المتاحة.', 'Restore failed. Check free space.'));return;}
  showToast(L('استُرجعت بياناتك ✓', 'Your data is back ✓')); setTimeout(() => location.reload(), 900);
};

// Native reminders: scheduled by Android so they arrive even when the app is closed
function smartPool(){
  const pool = []; for(let i = 0; i < 24; i++){ const m = afaqSmartNotifyMessage(currentLang()); if(m) pool.push(m); }
  return pool;
}
function syncNativeReminders(){
  const b = bridge(); if(!b) return;
  try{
    if(typeof b.scheduleDailyReminder === 'function'){
      const r = getData(K.REMINDER, { enabled: false, time: '20:00' }); const [hh, mm] = (r.time || '20:00').split(':').map(Number);
      b.scheduleDailyReminder(!!r.enabled, hh || 0, mm || 0, L('آفاق يذكّرك 🌿', 'Afaq reminder 🌿'), L('خذ لحظة لنفسك اليوم، وسجّل خطوتك الصغيرة.', 'Take a quiet moment for yourself and log your small step.'));
    }
    if(typeof b.scheduleSmartReminders === 'function'){
      const enabled = getData(K.SMART_NOTIFY, true);
      b.scheduleSmartReminders(!!enabled, parseInt(getData(K.SMART_NOTIFY_INT, '90'), 10) || 90, JSON.stringify(enabled?smartPool():[]));
    }
  }catch(e){}
}
window.afaqSyncNativeReminders = syncNativeReminders;
const nativeReminders = () => has('scheduleDailyReminder');
const _startReminderWatch = startReminderWatch;
window.startReminderWatch = startReminderWatch = function(){ if(nativeReminders()){ syncNativeReminders(); return; } _startReminderWatch(); };
const _startSmart = startSmartNotifyWatch;
window.startSmartNotifyWatch = startSmartNotifyWatch = function(){
  if(nativeReminders()){ syncNativeReminders(); return; }
  if(afaqSmartNotifyInterval) clearInterval(afaqSmartNotifyInterval);
  const minutes = parseInt(getData(K.SMART_NOTIFY_INT, '90'), 10) || 90;
  afaqSmartNotifyInterval = setInterval(() => { const h = new Date().getHours(); if(h < 9 || h >= 22) return; if(!getData(K.SMART_NOTIFY, true)) return; const m = afaqSmartNotifyMessage(currentLang()); if(m) sendAfaqNotification(m.t, m.b); }, minutes * 60000);
};
['toggleReminder', 'saveReminderTime', 'toggleSmartNotifications', 'saveSmartNotifyInterval', 'afaqToggleNotifyChip'].forEach(fn => {
  const orig = window[fn]; if(typeof orig !== 'function') return;
  window[fn] = function(){ const r = orig.apply(this, arguments); syncNativeReminders(); return r; };
});

/* ---------- language switch refresh ---------- */
const _toggleLanguage = toggleLanguage;
window.toggleLanguage = toggleLanguage = function(){
  _toggleLanguage(); buildNav(); syncNativeReminders();
  const cur = navStack[navStack.length - 1];
  if(cur === 'home') renderHomeV2(); else if(cur === 'insights') renderInsights(); else if(cur === 'mood') enhanceMood(); else if(cur === 'breathing') enhanceBreathing();
  if(cur === 'insights'){ const t = document.getElementById('screenTitle'); if(t) t.textContent = L('تقدّمي', 'My Progress'); }
};

/* ---------- system bars follow dark mode ---------- */
const _applyTheme = applyTheme;
window.applyTheme = applyTheme = function(mode){ _applyTheme(mode); if(has('setSystemTheme')) bridge().setSystemTheme(mode === 'dark'); const m = document.querySelector('meta[name=theme-color]'); if(m) m.content = mode === 'dark' ? '#0F1513' : '#F5F1E8'; };

/* ---------- boot ---------- */
function boot(){
  ensureInsightsScreen(); buildNav();
  if(navStack[navStack.length - 1] === 'home' && !document.querySelector('#screen-home .v2-today')) renderHomeV2();
  setTimeout(updateNav, 60); addEventListener('resize', updateNav);
  syncNativeReminders();
  if(has('setSystemTheme')) bridge().setSystemTheme(getData(K.THEME, 'light') === 'dark');
  document.addEventListener('visibilitychange', () => { if(!document.hidden && navStack[navStack.length - 1] === 'home') renderHomeV2(); });
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 0)); else boot();
})();
