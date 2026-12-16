'use strict';
/* ============ إعدادات عامة ============ */
const VERSION = '2.9.4';
// للمزامنة بحساب جوجل: ضع إعدادات Firebase هنا (الخطوات في الشرح المرفق). لو فاضي يشتغل التطبيق بوضع الضيف/الأوفلاين.
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCeqya2DH8tj9wsvbtfa3kpfTbiB8Es_CE",
  authDomain: "munjez-71a5e.firebaseapp.com",
  projectId: "munjez-71a5e",
  storageBucket: "munjez-71a5e.firebasestorage.app",
  messagingSenderId: "765958538435",
  appId: "1:765958538435:web:07222f5871fd46d81c4e76"
};
/* مثال:
const FIREBASE_CONFIG = { apiKey:"...", authDomain:"PROJECT.firebaseapp.com", projectId:"PROJECT", appId:"..." };
*/

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ============ الترجمة ============ */
const EN = {
'منجز':'Munjez','عمل':'Work','المعاملات':'Transactions','التنبيه':'Reminder','تنبيه':'Reminder','برنامج منجز بواسطة شريف رمضان':'Munjez by Sherif Ramadan','تم الحفظ':'Saved',
'أهلاً بيك في منجز':'Welcome to Munjez','إدارة مهامك وفلوسك وإنجازاتك':'Manage your tasks, money and achievements',
'الدخول بحساب Google':'Sign in with Google','المتابعة كضيف بدون تسجيل':'Continue as guest','بياناتك خاصة، ومفيش حد بيشوفها غيرك':'Your data is private',
'اليوم':'Today','الكل':'All','المعلقة':'Pending','المكتملة':'Completed','المستقبلية':'Upcoming','الإنجازات':'Achievements','الإعدادات':'Settings',
'شخصي':'Personal','شغل':'Work','عائلة':'Family','صحة':'Health','مالي':'Finance','دراسة':'Study','بدون فئة':'No category',
'أنجزت':'Done','من':'of','مهام':'tasks','سلسلة الإنجاز':'Streak','أيام':'days',
'اكتب المهمة... مثال: اجتماع الشغل':'Write a task... e.g. work meeting','المبلغ بالجنيه (اختياري)':'Amount in EGP (optional)',
'بدون فلوس':'No money','دخل +':'Income +','مصروف -':'Expense -','مهام فرعية - اكتبها مفصولة بفاصلة':'Subtasks - separated by commas',
'إضافة المهمة':'Add task','لا يتكرر':'No repeat','يومي':'Daily','أسبوعي':'Weekly','شهري':'Monthly','سنوي':'Yearly','أول كل شهر':'1st of month','أيام الشغل فقط':'Workdays only',
'🔍 ابحث في مهامك...':'🔍 Search your tasks...','مفيش مهام هنا':'No tasks here','بكرة':'Tomorrow','حذف':'Delete','تعديل':'Edit','انقل لليوم':'Move to today','ركّز':'Focus',
'إضافة مهمة فرعية':'Add subtask','إضافة':'Add','الدخل':'Income','المصروف':'Expense','الرصيد':'Balance','ج.م':'EGP',
'ميزانية':'Budget','استهلكت':'Used','فاضل':'Left','عرض الرسم البياني':'Show charts','إخفاء الرسم البياني':'Hide charts',
'المصاريف حسب الفئة':'Expenses by category','الدخل والمصروف خلال الشهر':'Income & expense this month','مفيش مصاريف':'No expenses',
'تنبيه: قربت تخلص الميزانية':'Warning: budget almost used','تنبيه: عديت الميزانية':'Alert: budget exceeded',
'الفئة':'Category','التاريخ':'Date','الأولوية':'Priority','التكرار':'Repeat','ملاحظات':'Notes','الوقت المقدر (دقائق)':'Estimated time (min)',
'حفظ':'Save','إلغاء':'Cancel','إغلاق':'Close','تعديل المهمة':'Edit task','عنوان المهمة':'Task title','المبلغ':'Amount','النوع':'Type',
'عالية':'High','متوسطة':'Medium','منخفضة':'Low','فئة جديدة':'New category','اسم الفئة':'Category name','اللون':'Color',
'المظهر':'Appearance','ليلي':'Dark','نهاري':'Light','تلقائي':'Auto','الحساب':'Account','تسجيل خروج':'Sign out','الدخول بجوجل':'Sign in with Google','ضيف':'Guest',
'القفل':'Lock','تفعيل القفل برقم سري':'Enable PIN lock','إلغاء القفل':'Disable lock','اللغة':'Language','English':'عربي',
'الميزانية':'Budget','الميزانية الشهرية':'Monthly budget','ميزانية الفئات':'Category budgets','حساب الفلوس':'Count money from','كل المهام':'All tasks','المكتملة فقط':'Completed only',
'النسخ الاحتياطي':'Backup','تصدير JSON':'Export JSON','تصدير Excel':'Export Excel','تصدير PDF':'Export PDF','استيراد من ملف':'Import from file',
'الفئات':'Categories','عن التطبيق':'About','سياسة الخصوصية':'Privacy policy','قيّم التطبيق':'Rate the app','تثبيت التطبيق':'Install app','رقم النسخة':'Version',
'تقرير منجز':'Munjez Report','الفترة':'Period','من تاريخ':'From','إلى تاريخ':'To','إجمالي الدخل':'Total income','إجمالي المصروف':'Total expense',
'ساعات التركيز اليوم':'Focus time today','ساعات التركيز في الفترة':'Focus time in period','تصدير تقرير':'Export report','المهام المنجزة':'Completed tasks','الحالة':'Status','مكتملة':'Done','معلقة':'Pending',
'وقت التركيز':'Focus mode','تركيز':'Focus','استراحة':'Break','بدء':'Start','إيقاف':'Pause','إعادة':'Reset','المهمة':'Task','بدون مهمة محددة':'No specific task',
'انتهت جلسة التركيز، خد استراحة':'Focus session finished, take a break','انتهت الاستراحة، يلا نركز':'Break over, back to focus',
'كلمة السر':'PIN','أدخل الرقم السري':'Enter PIN','رقم سري خطأ':'Wrong PIN','رقم سري من 4 أرقام':'4-digit PIN','تأكيد الرقم':'Confirm PIN','الرقمين مش متطابقين':'PINs do not match','اكتب 4 أرقام':'Enter 4 digits','تم تفعيل القفل':'Lock enabled','تم إلغاء القفل':'Lock disabled',
'استيراد':'Import','استيراد الكل':'Import all','وجدنا':'Found','معاملة مالية':'money entries','مكرر هيتخطى':'duplicates will be skipped','أول 5 مهام':'First 5 tasks','تم استيراد':'Imported','ملف غير مدعوم أو فاضي':'Unsupported or empty file',
'اكتب المهمة الأول':'Write the task first','تمت الإضافة':'Added','تم الحذف':'Deleted','تأكيد حذف المهمة؟':'Delete this task?','تم النقل':'Moved','إيقاف التكرار':'Stop repeating',
'عندك مهام قديمة كضيف، تحب تنقلها لحساب جوجل بتاعك؟':'You have guest tasks. Move them to your Google account?','نقل':'Move','ابدأ جديد':'Start fresh',
'شكراً لتقييمك!':'Thanks for rating!','شهر':'Month','مهام مستقبلية':'Upcoming tasks','أنجزت مهمة':'Achievements in period','المهام':'Tasks','الإنجاز':'Done',
'سياسة الخصوصية: بياناتك تتحفظ على جهازك فقط (وعلى حسابك السحابي لو سجلت بجوجل). لا تُباع ولا يشاهدها أحد غيرك، وتُحذف بحذف الحساب. لا نخزّن كلمة سر جوجل نهائياً. لا توجد إعلانات.':'Privacy: your data is stored on your device (and in your cloud account if you sign in with Google). It is never sold or seen by anyone else, and is deleted when you delete your account. Your Google password is never stored. No ads.'
};
let LANG = 'ar';
const t = s => (LANG === 'en' && EN[s]) ? EN[s] : s;

/* ============ التاريخ والأرقام ============ */
const pad = n => String(n).padStart(2, '0');
const ds = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => ds(new Date());
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
const addMonths = (s, n) => { const d = pd(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return ds(d); };
const loc = () => LANG === 'en' ? 'en-US' : 'ar-EG-u-nu-latn';
const fmtDate = s => new Intl.DateTimeFormat(loc(), {weekday:'long', day:'numeric', month:'long', year:'numeric'}).format(pd(s));
const fmtMonth = s => new Intl.DateTimeFormat(loc(), {month:'long', year:'numeric'}).format(pd(s));
const fmtShort = s => new Intl.DateTimeFormat(loc(), {day:'numeric', month:'short'}).format(pd(s));
const money = n => { const v = Math.round(n * 100) / 100; return (v < 0 ? '-' : '') + Math.abs(v).toLocaleString('en-US'); };
const mh = n => `<bdi dir="ltr">${money(n)}</bdi>`;
const fmtTime = s => { const [hh, mm] = String(s).split(':').map(Number); return new Intl.DateTimeFormat(loc(), {hour:'numeric', minute:'2-digit'}).format(new Date(2000, 0, 1, hh || 0, mm || 0)); };
const nowHM = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const hm = sec => { const m = Math.round(sec / 60); return Math.floor(m / 60) + ':' + pad(m % 60); };

/* ============ الحالة ============ */
const DEFAULT_CATS = [
  {id:'personal', name:'شخصي', color:'#0ea5e9'}, {id:'work', name:'عمل', color:'#0f766e'},
  {id:'family', name:'عائلة', color:'#ec4899'}, {id:'health', name:'صحة', color:'#22c55e'},
  {id:'money', name:'مالي', color:'#f59e0b'}, {id:'study', name:'دراسة', color:'#8b5cf6'}];
const defaultTemplates = () => [
  {id:'t_order', name:'طلبية', subs:['الطلب', 'الاستلام', 'التسجيل', 'السداد']},
  {id:'t_order_inv', name:'طلبية بفاتورة إلكترونية', subs:['الطلب', 'الاستلام', 'الفاتورة الإلكترونية', 'التسجيل', 'السداد']}];
const mzChk = (id, name, pts = 2) => ({id, name, type:'check', pts, days:[], modes:[], skip:false, tag:'', rt:''});
const defaultMizan = () => ({sections:[
  {id:'s_fard', name:'صلوات الفرائض', icon:'🕌', sub:'الأساس • الفريضة فقط هي الإلزامية يوميًا', items:['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'].map((n, i) => ({id:'i_fard' + i, name:n, type:'choice', opts:[{n:'جماعة + تكبيرة الإحرام', p:3}, {n:'جماعة', p:2}, {n:'منفردًا', p:1}, {n:'فاتتني / قضاء', p:0}], days:[], modes:[], skip:false, tag:'', rt:''}))},
  {id:'s_sunan', name:'السنن', icon:'🌿', sub:'الضحى، السنن الرواتب بالتفصيل، وقيام الليل والوتر', items:['صلاة الضحى', 'راتبة الفجر (2 قبل الفجر)', 'راتبة الظهر (4 قبل + 2 بعد)', 'راتبة المغرب (2 بعد)', 'راتبة العشاء (2 بعد)', 'قيام الليل', 'الوتر'].map((n, i) => mzChk('i_sunan' + i, n))},
  {id:'s_adhkar', name:'الأذكار', icon:'✨', sub:'حضور القلب وطمأنينة اليوم', items:['أذكار الصباح', 'أذكار المساء', 'أذكار النوم', 'أذكار الصلوات (بعد الصلاة)', 'ورد الذكر', 'ورد الصلاة على النبي ﷺ'].map((n, i) => mzChk('i_adhkar' + i, n))}
], days:{}, fired:{}, snz:{}});
const blank = () => ({v:1, tasks:[], tx:[], mz:defaultMizan(), az:{n:{}, c:[]}, vault:{recs:[]}, trash:[], templates:defaultTemplates(), cats:DEFAULT_CATS.map(c => ({...c})), settings:{theme:'auto', lang:'ar', pin:null, budget:0, catBudgets:{}, moneyMode:'all', azAuto:true, azVib:true}, focusLog:{}, updated:0});
let S = null;
let session = null;
const ui = {page:'home', date:today(), cat:'all', filter:'day', q:'', prio:'m', ntype:'none', chart:false, openSub:null, calMonth:today(), agenda:false, mzDate:'', mzTab:'day', mzRange:'week', mzFold:{}, mzType:'check', aCat:'all', aFrom:'', aTo:'', mFrom:'', mTo:'', mType:'all', mCat:'all', mQ:'', xType:'out'};
const fb = {ready:false};

const dataKey = () => session && session.mode === 'google' ? 'munjez_u_' + session.uid : 'munjez_guest';
function normalizeData(d) {
  const b = blank();
  d = d && typeof d === 'object' ? d : {};
  const r = {...b, ...d, settings:{...b.settings, ...(d.settings || {})}};
  r.tasks = Array.isArray(d.tasks) ? d.tasks : [];
  r.cats = Array.isArray(d.cats) && d.cats.length ? d.cats : b.cats;
  r.focusLog = d.focusLog || {};
  r.tx = Array.isArray(d.tx) ? d.tx : [];
  r.templates = Array.isArray(r.templates) ? r.templates : defaultTemplates();
  r.mz = normMz(r.mz);
  r.az = {n:(d.az && d.az.n && typeof d.az.n === 'object') ? d.az.n : {}, c:(d.az && Array.isArray(d.az.c)) ? d.az.c : []};
  r.vault = {recs:(d.vault && Array.isArray(d.vault.recs)) ? d.vault.recs : []}; r.trash = Array.isArray(d.trash) ? d.trash : [];
  r._st = (d._st && typeof d._st === 'object') ? d._st : {}; r._gone = (d._gone && typeof d._gone === 'object') ? d._gone : {};
  return migrateCats(r);
}
// دمج فئة "شغل" القديمة في "عمل"
function migrateCats(r) {
  const w = r.cats.find(c => c.id === 'work');
  if (w && (w.name === 'شغل' || w.name === 'عمل')) {
    const other = r.cats.find(c => c.id !== 'work' && String(c.name).trim() === 'عمل');
    if (other) {
      r.tasks.forEach(x => { if (x.cat === 'work') x.cat = other.id; });
      (r.tx || []).forEach(x => { if (x.cat === 'work') x.cat = other.id; });
      const cb = r.settings.catBudgets || {};
      if (cb.work) { cb[other.id] = (+cb[other.id] || 0) + (+cb.work); delete cb.work; }
      r.cats = r.cats.filter(c => c.id !== 'work');
    } else if (w.name === 'شغل') { w.name = 'عمل'; }
  }
  return r;
}
function loadData() { try { S = normalizeData(JSON.parse(localStorage.getItem(dataKey()))); } catch (e) { S = blank(); } SNAP = flat(S); }
let savedTimer, pushTimer;
/* ---- مزامنة بالدمج: كل عنصر له ختم زمني، فلا يمحو جهاز بيانات جهاز آخر ---- */
let SNAP = {};
function flat(d) {
  const m = {}, J = JSON.stringify;
  const st = (d.mz && d.mz.sections) || [];
  d.tasks.forEach(x => { if (x && x.id) m['t:' + x.id] = J(x); });
  d.tx.forEach(x => { if (x && x.id) m['x:' + x.id] = J(x); });
  (d.templates || []).forEach(x => { if (x && x.id) m['p:' + x.id] = J(x); });
  d.cats.forEach(x => { if (x && x.id) m['c:' + x.id] = J(x); });
  st.forEach(x => { if (x && x.id) m['s:' + x.id] = J(x); });
  Object.keys(d.mz.days).forEach(dt => { const r = d.mz.days[dt] || {}; ['v', 'modes', 'off', 'skip', 'nums'].forEach(f => { const o = r[f] || {}; Object.keys(o).forEach(k => { m['d:' + dt + '|' + f + '|' + k] = J(o[k]); }); }); });
  Object.keys(d.mz.fired || {}).forEach(k => { m['z:f|' + k] = J(d.mz.fired[k]); });
  Object.keys(d.mz.snz || {}).forEach(k => { m['z:s|' + k] = J(d.mz.snz[k]); });
  Object.keys((d.az && d.az.n) || {}).forEach(k => { m['n:' + k] = J(d.az.n[k]); });
  ((d.az && d.az.c) || []).forEach(x => { if (x && x.id) m['u:' + x.id] = J(x); });
  ((d.vault && d.vault.recs) || []).forEach(x => { if (x && x.id) m['v:' + x.id] = J(x); });
  (d.trash || []).forEach(x => { if (x && x.id) m['r:' + x.id] = J(x); });
  Object.keys(d.focusLog || {}).forEach(k => { m['f:' + k] = J(d.focusLog[k]); });
  Object.keys(d.settings || {}).forEach(k => { m['g:' + k] = J(d.settings[k]); });
  return m;
}
// تغييرات تلقائية (نقل/تكرار/تنبيه) لا تأخذ ختمًا زمنيًا جديدًا: وإلا غلبت إنهاء/تعديل المستخدم القادم من جهاز آخر
// إعادة رسم بعد وصول تحديث من السحابة: بلا قفز لأعلى الصفحة، وبلا مقاطعة من يكتب
const typing = () => { const a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
function softRefresh() {
  if (typing()) { ui._dirty = true; return; }
  const y = window.scrollY; shell(); window.scrollTo(0, y);
}
function quietEnd() { if (S) SNAP = flat(S); }
const sigOf = d => { const so = o => { const r = {}; Object.keys(o || {}).sort().forEach(k => { r[k] = o[k]; }); return r; }; return JSON.stringify([so(flat(d)), so(d._st), so(d._gone)]); };
function stamp() {
  if (!S) return;
  S._st = S._st || {}; S._gone = S._gone || {};
  const cur = flat(S), now = Date.now();
  for (const k in cur) if (SNAP[k] !== cur[k]) { S._st[k] = now; delete S._gone[k]; }
  for (const k in SNAP) if (!(k in cur)) { S._gone[k] = now; delete S._st[k]; }
  SNAP = cur;
}
// يرجع {present, ts} لمفتاح في نسخة
function side(d, fl, k) {
  if (k in fl) return {p:true, ts:(d._st && d._st[k]) || 0};
  if (d._gone && d._gone[k]) return {p:false, ts:d._gone[k]};
  return {p:false, ts:-1};
}
function mergeData(L, R) {
  const fl = flat(L), fr = flat(R), keys = new Set([...Object.keys(fl), ...Object.keys(fr), ...Object.keys(L._gone || {}), ...Object.keys(R._gone || {})]);
  const out = {}, st = {}, gone = {};
  const pref = (L.updated || 0) >= (R.updated || 0) ? 'L' : 'R';
  keys.forEach(k => {
    const a = side(L, fl, k), b = side(R, fr, k);
    let w;
    if (a.ts > b.ts) w = 'L'; else if (b.ts > a.ts) w = 'R';
    else if (a.p && !b.p) w = 'L'; else if (b.p && !a.p) w = 'R'; else w = pref;
    const x = w === 'L' ? a : b, f = w === 'L' ? fl : fr;
    if (x.p) { out[k] = f[k]; if (x.ts > 0) st[k] = x.ts; } else if (x.ts > 0) gone[k] = x.ts;
  });
  // إعادة البناء: نبدأ بترتيب النسخة المحلية ثم الجديد
  const r = JSON.parse(JSON.stringify({...L, tasks:[], tx:[], templates:[], cats:[], focusLog:{}, settings:{}, az:{n:{}, c:[]}, vault:{recs:[]}, trash:[], mz:{...L.mz, sections:[], days:{}, fired:{}, snz:{}}}));
  const seen = new Set();
  const put = (k, arr) => { if (k in out && !seen.has(k)) { seen.add(k); arr.push(JSON.parse(out[k])); } };
  const colsOf = (d, pre) => ({t:d.tasks, x:d.tx, p:d.templates || [], c:d.cats, s:(d.mz.sections || []), u:(d.az && d.az.c) || [], v:(d.vault && d.vault.recs) || [], r:d.trash || []}[pre]);
  [['t', r.tasks], ['x', r.tx], ['p', r.templates], ['c', r.cats], ['s', r.mz.sections], ['u', r.az.c], ['v', r.vault.recs], ['r', r.trash]].forEach(([pre, arr]) => {
    [L, R].forEach(d => colsOf(d, pre).forEach(x => { if (x && x.id) put(pre + ':' + x.id, arr); }));
  });
  keys.forEach(k => {
    if (!(k in out)) return;
    const v = JSON.parse(out[k]);
    if (k[0] === 'n') r.az.n[k.slice(2)] = v;
    else if (k[0] === 'd') { const [dt, f, ...ks] = k.slice(2).split('|'); const rec = r.mz.days[dt] = r.mz.days[dt] || {}; (rec[f] = rec[f] || {})[ks.join('|')] = v; }
    else if (k.startsWith('z:f|')) r.mz.fired[k.slice(4)] = v;
    else if (k.startsWith('z:s|')) r.mz.snz[k.slice(4)] = v;
    else if (k[0] === 'f') r.focusLog[k.slice(2)] = v;
    else if (k[0] === 'g') r.settings[k.slice(2)] = v;
  });
  r.updated = Math.max(L.updated || 0, R.updated || 0, Date.now());
  r._st = st; r._gone = gone;
  return r;
}
const syncInfo = {last:0, err:'', busy:false};
let syncP = null, syncAgain = false;
function save() {
  stamp();
  S.updated = Date.now();
  try { localStorage.setItem(dataKey(), JSON.stringify(S)); } catch (e) { toast('⚠️ المساحة ممتلئة'); }
  const s = $('#saved'); if (s) { s.classList.add('on'); clearTimeout(savedTimer); savedTimer = setTimeout(() => s.classList.remove('on'), 1400); }
  if (typeof pushQueue === 'function') pushQueue();
  if (session && session.mode === 'google' && fb.ready) { clearTimeout(pushTimer); pushTimer = setTimeout(cloudSync, 1500); }
}
function toast(msg) {
  const e = document.createElement('div'); e.className = 'toast'; e.textContent = t(msg); document.body.appendChild(e); setTimeout(() => e.remove(), 2200);
}
const cat = id => S.cats.find(c => c.id === id);
const catName = id => { const c = cat(id); if (!c) return t('بدون فئة'); return t(c.name); };
const catColor = id => (cat(id) || {color:'#94a3b8'}).color;
const PR = {h:'عالية', m:'متوسطة', l:'منخفضة'};
const RP = {none:'لا يتكرر', daily:'يومي', weekly:'أسبوعي', monthly:'شهري', yearly:'سنوي', first:'أول كل شهر', workdays:'أيام الشغل فقط'};

/* ============ المظهر ============ */
function applyTheme() {
  const th = S ? S.settings.theme : (JSON.parse(localStorage.getItem('munjez_prefs') || '{}').theme || 'auto');
  const dark = th === 'dark' || (th === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#0b1514' : '#0f766e';
  const b = $('#themeBtn'); if (b) b.textContent = dark ? '☀️' : '🌙';
}
function applyLang() {
  document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'en' ? 'ltr' : 'rtl';
  document.title = t('منجز');
}
function savePrefs() { localStorage.setItem('munjez_prefs', JSON.stringify({theme:S.settings.theme, lang:S.settings.lang})); }
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => S && applyTheme());

/* ============ نوافذ ============ */
function openModal(title, body) {
  const m = $('#modal');
  m.innerHTML = `<div class="mbox"><div class="mh"><span>${title}</span><button data-a="closeModal" aria-label="${t('إغلاق')}">✕</button></div>${body}</div>`;
  m.hidden = false;
}
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; setTimeout(() => typeof showDue === 'function' && showDue(), 300); }
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });

/* ============ الدخول ============ */
function showLogin() {
  const prefs = JSON.parse(localStorage.getItem('munjez_prefs') || '{}'); LANG = prefs.lang || 'ar'; applyLang(); applyTheme();
  $('#root').innerHTML = `<div class="login"><div class="lbox">
    <div class="big">م</div><h1 style="margin:0 0 4px">${t('أهلاً بيك في منجز')}</h1>
    <p style="color:var(--mut);margin:0 0 6px">${t('إدارة مهامك وفلوسك وإنجازاتك')}</p>
    <button class="gbtn" data-a="google"><svg width="22" height="22" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>${t('الدخول بحساب Google')}</button>
    <button class="btn sec" data-a="guest">${t('المتابعة كضيف بدون تسجيل')}</button>
    <p style="font-size:13px;color:var(--mut);margin:14px 0 0">🔒 ${t('بياناتك خاصة، ومفيش حد بيشوفها غيرك')}</p>
    <p style="font-size:12.5px;color:var(--mut);margin:6px 0 0">${t('برنامج منجز بواسطة شريف رمضان')}</p></div></div>`;
}
function setSession(s) { session = s; localStorage.setItem('munjez_session', JSON.stringify(s)); }
function enterGuest() {
  setSession({mode:'guest'}); loadData(); startApp();
}
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); }); }
async function loadFirebase() {
  if (fb.ready) return true; if (!FIREBASE_CONFIG) return false;
  const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
  for (const f of ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js']) await loadScript(base + f);
  firebase.initializeApp(FIREBASE_CONFIG); fb.auth = firebase.auth(); fb.db = firebase.firestore(); fb.ready = true; return true;
}
async function googleSignIn() {
  if (!FIREBASE_CONFIG) {
    openModal('تسجيل الدخول بجوجل', `<p>الدخول بجوجل محتاج ربط التطبيق بمشروع Firebase مجاني (مرة واحدة):</p><ol style="padding-inline-start:20px;line-height:1.9"><li>ادخل <b>console.firebase.google.com</b> وأنشئ مشروع.</li><li>Authentication ← Sign-in method ← فعّل <b>Google</b>.</li><li>Firestore Database ← Create database.</li><li>Project settings ← Add web app ← انسخ كائن <b>firebaseConfig</b>.</li><li>الصقه في أول ملف <b>index.html</b> مكان <code>FIREBASE_CONFIG</code>.</li><li>Authentication ← Settings ← Authorized domains ← أضف <b>shariframadan.github.io</b>.</li></ol><p>لحد ما تعمل ده، كمّل كضيف — كل المميزات شغالة أوفلاين على جهازك.</p><button class="btn" data-a="closeModal">${t('إغلاق')}</button>`);
    return;
  }
  try {
    await loadFirebase();
    const p = new firebase.auth.GoogleAuthProvider();
    try { const r = await fb.auth.signInWithPopup(p); await onGoogleUser(r.user); }
    catch (e) {
      if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) { localStorage.setItem('munjez_redir', '1'); await fb.auth.signInWithRedirect(p); }
      else throw e;
    }
  } catch (e) { toast('تعذّر تسجيل الدخول: ' + (e.code || e.message)); }
}
async function onGoogleUser(u) {
  setSession({mode:'google', uid:u.uid, name:u.displayName || '', email:u.email || '', photo:u.photoURL || ''});
  loadData();
  try {
    const snap = await fb.db.collection('munjez').doc(u.uid).get();
    if (snap.exists) { stamp(); S = normalizeData(mergeData(S, normalizeData(JSON.parse(snap.data().json)))); SNAP = flat(S); }
  } catch (e) { /* أوفلاين */ }
  let guest = null; try { guest = JSON.parse(localStorage.getItem('munjez_guest')); } catch (e) {}
  const mk = 'munjez_migrated_' + u.uid;
  save(); startApp();
  if (guest && guest.tasks && guest.tasks.length && !localStorage.getItem(mk)) {
    openModal('نقل المهام', `<p>${t('عندك مهام قديمة كضيف، تحب تنقلها لحساب جوجل بتاعك؟')}</p><div class="row"><button class="btn" data-a="migrate">${t('نقل')}</button><button class="btn sec" data-a="noMigrate">${t('ابدأ جديد')}</button></div>`);
  }
}
function migrateGuest(doIt) {
  localStorage.setItem('munjez_migrated_' + session.uid, '1');
  if (doIt) { try { mergeImport(normalizeData(JSON.parse(localStorage.getItem('munjez_guest')))); } catch (e) {} localStorage.removeItem('munjez_guest'); }
  closeModal(); refreshAll();
}
async function cloudSync() {
  if (!fb.ready || !session || session.mode !== 'google') return false;
  if (!navigator.onLine) { syncInfo.err = 'offline'; return false; }
  if (syncP) { syncAgain = true; return syncP; }
  syncP = (async () => {
    try {
      const u = await new Promise(res => { const un = fb.auth.onAuthStateChanged(x => { try { un(); } catch (e) {} res(x); }); });
      if (!u || u.uid !== session.uid) { syncInfo.err = 'auth'; return false; }
      const ref = fb.db.collection('munjez').doc(session.uid);
      let changed = false;
      const run = async read => {            // قراءة ← دمج ← كتابة (داخل معاملة حتى لا يطغى جهاز على آخر)
        const snap = await read();
        stamp();
        let same = false;
        if (snap.exists) {
          const cd = normalizeData(JSON.parse(snap.data().json));
          const before = JSON.stringify(flat(S));
          const m = normalizeData(mergeData(S, cd));
          changed = changed || JSON.stringify(flat(m)) !== before;
          same = sigOf(m) === sigOf(cd);
          S = m; SNAP = flat(S);
          try { localStorage.setItem(dataKey(), JSON.stringify(S)); } catch (e) {}
        }
        return {same, snap};
      };
      if (fb.db.runTransaction) {
        await fb.db.runTransaction(async tx => { const r = await run(() => tx.get(ref)); if (!r.same) tx.set(ref, {json:JSON.stringify(S), updated:S.updated}); });
      } else {
        const r = await run(() => ref.get()); if (!r.same) await ref.set({json:JSON.stringify(S), updated:S.updated});
      }
      syncInfo.last = Date.now(); syncInfo.err = '';
      if (changed) { LANG = S.settings.lang || 'ar'; applyLang(); applyTheme(); if ($('#modal').hidden) softRefresh(); }
      return true;
    } catch (e) { syncInfo.err = (e && (e.code || e.message)) || 'error'; return false; }
  })();
  const r = await syncP; syncP = null;
  if (syncAgain) { syncAgain = false; return cloudSync(); }
  if (ui.page === 'settings') { const b = $('#syncStat'); if (b) b.textContent = syncText(); }
  return r;
}
const cloudPush = cloudSync;
const syncText = () => syncInfo.err ? '⚠️ ' + t(syncInfo.err === 'offline' ? 'لا يوجد إنترنت' : 'تعذّرت المزامنة') + ' (' + syncInfo.err + ')' : syncInfo.last ? '✅ ' + t('آخر مزامنة') + ' ' + new Date(syncInfo.last).toLocaleTimeString(LANG === 'en' ? 'en' : 'ar-EG', {hour:'2-digit', minute:'2-digit'}) : t('لم تتم بعد');
async function signOut() {
  if (!confirm(LANG === 'en' ? 'Sign out? Local data on this device will be removed (your cloud account keeps it).' : 'تسجيل الخروج؟ هتتمسح البيانات من الجهاز ده بس، والحساب هيفضل موجود على السحابة.')) return;
  if (session.mode === 'google') {
    toast('جارٍ المزامنة قبل الخروج...');
    const ok = fb.ready ? await Promise.race([cloudSync(), new Promise(r => setTimeout(() => r(false), 8000))]) : false;
    if (!ok && !confirm(LANG === 'en' ? 'Could not sync. Signing out now may LOSE recent changes. Sign out anyway?' : '⚠️ تعذّرت المزامنة. لو خرجت دلوقتي ممكن تضيع آخر تعديلاتك. تخرج برضه؟')) return;
    localStorage.removeItem(dataKey()); try { fb.auth && fb.auth.signOut(); } catch (e) {}
  }
  localStorage.removeItem('munjez_session'); session = null; S = null; showLogin();
}

/* ============ القفل ============ */
async function hashPin(p) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('munjez|' + p)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { return btoa('munjez|' + p); }
}
function showLock() {
  const L = $('#lock'); let v = '';
  const draw = () => {
    L.innerHTML = `<div style="font-size:48px">🔒</div><div style="font-weight:800;font-size:20px">${t('أدخل الرقم السري')}</div><div class="pins">${[0,1,2,3].map(i => `<i class="${i < v.length ? 'f' : ''}"></i>`).join('')}</div><div class="pad">${[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map(k => k === '' ? '<span></span>' : `<button data-k="${k}">${k}</button>`).join('')}</div>`;
  };
  L.hidden = false; draw();
  L.onclick = async e => {
    const k = e.target.dataset && e.target.dataset.k; if (k == null) return;
    if (k === '⌫') v = v.slice(0, -1); else if (v.length < 4) v += k;
    draw();
    if (v.length === 4) {
      if (await hashPin(v) === S.settings.pin) { L.hidden = true; L.innerHTML = ''; }
      else { toast('رقم سري خطأ'); v = ''; setTimeout(draw, 250); }
    }
  };
}
function pinModal() {
  if (S.settings.pin) {
    openModal(t('إلغاء القفل'), `<div class="lbl">${t('أدخل الرقم السري')}</div><input id="pin1" type="password" inputmode="numeric" maxlength="4" autocomplete="off"><div class="row"><button class="btn red" data-a="pinOff">${t('إلغاء القفل')}</button></div>`);
  } else {
    openModal(t('تفعيل القفل برقم سري'), `<div class="lbl">${t('رقم سري من 4 أرقام')}</div><input id="pin1" type="password" inputmode="numeric" maxlength="4" autocomplete="off"><div class="lbl">${t('تأكيد الرقم')}</div><input id="pin2" type="password" inputmode="numeric" maxlength="4" autocomplete="off"><div class="row"><button class="btn" data-a="pinOn">${t('حفظ')}</button></div>`);
  }
}

/* ============ التكرار ============ */
function nextOcc(r, from) {
  switch (r) {
    case 'daily': return addDays(from, 1);
    case 'weekly': return addDays(from, 7);
    case 'monthly': return addMonths(from, 1);
    case 'yearly': return addMonths(from, 12);
    case 'first': { const d = pd(from); return ds(new Date(d.getFullYear(), d.getMonth() + 1, 1)); }
    case 'workdays': { let n = addDays(from, 1); while ([5, 6].includes(pd(n).getDay())) n = addDays(n, 1); return n; }
  }
  return null;
}
function ensureRecurring() {
  const td = today(); let changed = false; stamp();
  S.tasks.slice().forEach(x => {
    if (!x.repeat || x.repeat === 'none') return;
    if (!x.nextDue) x.nextDue = nextOcc(x.repeat, x.date);
    let n = 0;
    while (x.nextDue && x.nextDue <= td && n++ < 800) {
      if (x.nextDue >= addDays(td, -45) && !S.tasks.some(y => y.id === 'r_' + x.id + '_' + x.nextDue)) {
        S.tasks.push({...x, id:'r_' + x.id + '_' + x.nextDue, date:x.nextDue, done:false, doneDay:null, doneAt:'', reminded:false, subs:x.subs.map(s => ({t:s.t, d:false, time:s.time || ''})), repeat:'none', nextDue:null, srcId:x.id, created:Date.now() + n});
      }
      x.nextDue = nextOcc(x.repeat, x.nextDue); changed = true;
    }
  });
  if (changed) { quietEnd(); save(); }
}

