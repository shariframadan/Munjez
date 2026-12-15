'use strict';
/* ============ المهام ============ */
const prioRank = {h:0, m:1, l:2};
function sortTasks(a) {
  return a.slice().sort((x, y) => (x.done - y.done) || (ui.filter === 'future' ? x.date.localeCompare(y.date) : 0) || (prioRank[x.prio] - prioRank[y.prio]) || (y.created - x.created));
}
function visibleTasks() {
  const td = today(); let a = S.tasks;
  if (ui.cat !== 'all') a = a.filter(x => x.cat === ui.cat);
  if (ui.filter === 'day') a = a.filter(x => x.date === ui.date);
  else if (ui.filter === 'done') a = a.filter(x => x.done);
  else if (ui.filter === 'pending') a = a.filter(x => !x.done);
  else if (ui.filter === 'future') a = a.filter(x => x.date > td);
  if (ui.q) {
    const q = ui.q.toLowerCase();
    a = a.filter(x => [x.title, x.notes, catName(x.cat), x.amount, ...x.subs.map(s => s.t)].join(' ').toLowerCase().includes(q));
  }
  return sortTasks(a);
}
const T = id => S.tasks.find(x => x.id === id);
function syncDone(x) {
  if (x.subs.length) { const all = x.subs.every(s => s.d); if (all !== x.done) setDone(x, all); }
}
function setDone(x, v) { x.done = v; x.doneDay = v ? today() : null; x.doneAt = v ? nowHM() : ''; }
// المهمة المنتهية تنتقل لأسفل القائمة: نثبّت الشاشة على المهمة المجاورة (لا على المهمة نفسها) فتبقى في مكانك
function anchorNear(id) {
  const el = document.querySelector('#list [data-tid="' + id + '"]'); if (!el) return undefined;
  const n = el.nextElementSibling, p = el.previousElementSibling;
  return n && n.dataset.tid ? n.dataset.tid : p && p.dataset.tid ? p.dataset.tid : undefined;
}
function toggleTask(id) {
  const x = T(id); if (!x) return;
  const near = anchorNear(id);
  setDone(x, !x.done); if (x.done) x.subs.forEach(s => { if (!s.d) { s.d = true; s.doneAt = nowHM(); } });
  save(); refreshHome(near);
}
function toggleSub(id, i) {
  const x = T(id); if (!x || !x.subs[i]) return; const near = anchorNear(id), was = x.done;
  x.subs[i].d = !x.subs[i].d; x.subs[i].doneAt = x.subs[i].d ? nowHM() : ''; syncDone(x); save();
  refreshHome(x.done !== was ? near : id);   // إن اكتملت المهمة بإنهاء آخر فرعية فستنتقل: نثبّت على جارتها
}
const TIME_RE = /\s*(?:@\s*)?([0-9٠-٩]{1,2})[:：]([0-9٠-٩]{2})\s*(ص|م|am|pm|AM|PM)?\s*$/;
function parseSubItem(str) {
  str = String(str).trim(); const m = str.match(TIME_RE); let time = '';
  if (m) {
    let hh = +latin(m[1]), mm = +latin(m[2]); const ap = (m[3] || '').toLowerCase();
    if ((ap === 'م' || ap === 'pm') && hh < 12) hh += 12; if ((ap === 'ص' || ap === 'am') && hh === 12) hh = 0;
    const rest = str.slice(0, m.index).trim();
    if (hh < 24 && mm < 60 && rest) { time = pad(hh) + ':' + pad(mm); str = rest; }
  }
  return {t:str, d:false, time, doneAt:''};
}
function parseSubs(str, nlOnly) { return String(str || '').split(nlOnly ? /\n/ : /[,،\n]/).map(s => s.trim()).filter(Boolean).map(parseSubItem); }

const ADD_IDS = ['nt', 'nc', 'nd', 'na', 'ns', 'nr', 'ntm', 'nrm'];
function addSnap() { const o = {}; ADD_IDS.forEach(i => { const e = $('#' + i); if (e) o[i] = e.value; }); return o; }
function openAdd(v) {
  v = v || {};
  openModal('➕ ' + t('مهمة جديدة'), `<div class="addm">
    <input id="nt" placeholder="${t('اكتب المهمة... مثال: اجتماع الشغل')}" style="font-size:18px;min-height:52px" data-enter="addTask" autocomplete="off">
    <div class="row r2"><div><div class="lbl">🗂️ ${t('الفئة')}</div><select id="nc"></select></div><div><div class="lbl">📅 ${t('التاريخ')}</div><input type="date" id="nd" value="${ui.date}"></div></div>
    <div class="lbl">🚩 ${t('الأولوية')}</div><div class="pri" id="prio" style="margin-bottom:6px">${['h', 'm', 'l'].map(p => `<button data-a="prio" data-id="${p}" class="${ui.prio === p ? 'on' : ''}" title="${t(PR[p])}"><span class="pd p-${p}"></span></button>`).join('')}</div>
    <div class="lbl">💰 ${t('المبلغ (اختياري)')}</div>
    <div class="row"><input id="na" inputmode="decimal" placeholder="${t('المبلغ بالجنيه (اختياري)')}"><div class="seg" id="ntype">${[['none', 'بدون فلوس'], ['in', 'دخل'], ['out', 'مصروف']].map(([k, n]) => `<button data-a="ntype" data-id="${k}" class="${k !== 'none' ? k + ' ' : ''}${ui.ntype === k ? 'on' : ''}">${t(n)}</button>`).join('')}</div></div>
    <div class="lbl">📋 ${t('قالب جاهز')}</div><div class="row"><select id="ntp">${tplOptions()}</select><button class="btn sec" data-a="tplSave">💾 ${t('حفظ كقالب')}</button></div>
    <div class="lbl">☑️ ${t('المهام الفرعية')}</div><div class="row"><input id="ns" placeholder="${t('مهام فرعية - اكتبها مفصولة بفاصلة')}"></div>
    <div class="row r2"><div><div class="lbl">🔁 ${t('التكرار')}</div><select id="nr">${Object.keys(RP).map(k => `<option value="${k}">${t(RP[k])}</option>`).join('')}</select></div><div><div class="lbl">⏰ ${t('وقت التنفيذ (اختياري)')}</div><input type="time" id="ntm"></div></div>
    <div class="lbl">🔔 ${t('التنبيه')}</div><div class="row"><select id="nrm">${remOptions(null)}</select></div>
    <div class="row" style="margin-top:12px"><button class="btn" data-a="addTask">${t('إضافة المهمة')}</button><button class="btn sec" data-a="addTask" data-id="more">${t('إضافة وأخرى')}</button></div></div>`);
  fillCatSelect(); const d = $('#nd'); d.value = ui.date;
  ADD_IDS.forEach(i => { if (v[i] !== undefined && $('#' + i)) $('#' + i).value = v[i]; });
  if (!v.nt) setTimeout(() => { const n = $('#nt'); if (n) n.focus(); }, 60);
}
const workCatId = () => (S.cats.find(c => String(c.name).trim() === 'عمل') || S.cats.find(c => c.id === 'work') || S.cats[0]).id;
function addTask(keep) {
  const title = $('#nt').value.trim(); if (!title) { $('#nt').focus(); return toast('اكتب المهمة الأول'); }
  const amount = Math.abs(parseFloat(latin($('#na').value))) || 0;
  const type = amount > 0 ? (ui.ntype === 'none' ? 'out' : ui.ntype) : 'none';
  const date = $('#nd').value || today(), rep = $('#nr').value;
  const tm = $('#ntm').value || '', rm = $('#nrm').value;
  if (rm !== '' && !tm) { $('#ntm').focus(); return toast('حدد وقت المهمة عشان التنبيه'); }
  if (rm !== '') askNotifPerm();
  const x = {id:uid(), title, cat:$('#nc').value, date, done:false, doneDay:null, prio:ui.prio, est:0, amount, type, subs:parseSubs($('#ns').value), repeat:rep, nextDue:rep !== 'none' ? nextOcc(rep, date) : null, notes:'', created:Date.now(), time:tm, remind:rm === '' ? null : Number(rm), reminded:false, doneAt:''};
  S.tasks.push(x); save();
  $('#nt').value = ''; $('#na').value = ''; $('#ns').value = ''; $('#ntm').value = ''; $('#nrm').value = ''; $('#ntp').value = '';
  if (ui.filter !== 'day' && ui.filter !== 'all') ui.filter = 'day';
  if (ui.filter === 'day' && date !== ui.date) { ui.date = date; syncDateInputs(); }
  ensureRecurring(); refreshHome();
  if (keep) { toast('تمت الإضافة ✓ — أضف التالية'); const n = $('#nt'); if (n) n.focus(); } else { closeModal(); toast('تمت الإضافة'); }
}
function addSub(id) {
  const inp = $('#subin'); const v = inp.value.trim(); if (!v) return;
  const x = T(id); x.subs.push(parseSubItem(v)); if (x.done) setDone(x, false);
  save(); refreshHome(); setTimeout(() => { const i = $('#subin'); i && i.focus(); }, 30);
}
function delTask(id) { if (!confirm(t('تأكيد حذف المهمة؟'))) return; const dx = S.tasks.find(x => x.id === id); if (dx) trashAdd('task', dx, dx.title); S.tasks = S.tasks.filter(x => x.id !== id); save(); refreshHome(); toast('تم الحذف'); }
function moveTask(id, date) { const x = T(id); x.date = date; delete x.mvFrom; save(); refreshHome(); toast('تم النقل'); }


/* ============ نقل المهام غير المنتهية لليوم تلقائيًا ============ */
function rollover() {
  if (S.settings.rollover === false) return [];
  const td = today(), lim = addDays(td, -14), moved = [], now = Date.now(); stamp();
  S.tasks.forEach(x => {
    if (x.done || !x.date || x.date >= td) return;
    if (x.date < lim && !x.mvFrom) return;                       // لا نُغرق اليوم بمهام قديمة جدًا
    if ((x.repeat && x.repeat !== 'none') || x.srcId || x.keep) return;   // المتكررة وما ثُبّت تاريخه
    if (x.amount > 0 && x.type !== 'none') return;                // المالية تبقى بتاريخها لسلامة التقارير
    x.mvFrom = x.mvFrom || x.date; x.date = td; x.snooze = null;
    const ra = remindAt(x); x.reminded = ra !== null && ra <= now;  // لا تنبيه بأثر رجعي
    moved.push(x.id);
  });
  if (moved.length) { quietEnd(); save(); }
  return moved;
}
function rollModal(ids) {
  const L = ids.map(id => S.tasks.find(x => x.id === id)).filter(x => x && x.mvFrom && !x.done);
  if (!L.length || !$('#modal').hidden) return;
  openModal('⏩ ' + t('تم نقل مهام غير منتهية لليوم'), `<p class="mut" style="margin-top:0">${t('نُقلت هذه المهام إلى اليوم حتى لا تُنسى. اضغط «أبقِ تاريخها» لإرجاع أي مهمة إلى تاريخها الأصلي وعدم نقلها مرة أخرى.')}</p>` + L.map(x => `<div class="vtr" id="rl_${x.id}"><div class="vti"><span class="vtic">⏩</span><div><b>${esc(x.title)}</b><small>${t('من')} ${fmtShort(x.mvFrom)} • ${daysBetween(x.mvFrom, today())} ${t('يوم')}</small></div></div><div class="vta"><button class="btn inl" data-a="rollKeep" data-id="${x.id}">${t('أبقِ تاريخها')}</button></div></div>`).join('') + `<div class="row" style="margin-top:12px"><button class="btn" data-a="closeModal">${t('تمام')}</button></div>`);
}
function rollKeep(id) {
  const x = T(id); if (!x || !x.mvFrom) return; x.date = x.mvFrom; x.keep = true; delete x.mvFrom;
  const ra = remindAt(x); if (ra !== null) x.reminded = true; save(); const r = $('#rl_' + id); if (r) r.remove(); refreshHome(); toast('أُبقي التاريخ الأصلي');
}

function taskHTML(x) {
  const sd = x.subs.filter(s => s.d).length;
  const amt = x.amount > 0 && x.type !== 'none' ? `<span class="${x.type === 'in' ? 'in' : 'out'}">${x.type === 'in' ? '+' : '-'}${mh(x.amount)} ${t('ج.م')}</span>` : '';
  const future = x.date > today();
  const timeInfo = (x.time ? `<span>⏰ ${fmtTime(x.time)}${x.remind != null && x.remind !== '' ? ' 🔔' : ''}</span>` : '') + (x.done && x.doneAt ? `<span>✓ ${fmtTime(x.doneAt)}</span>` : '');
  const subInfo = s => (s.time || (s.d && s.doneAt)) ? `<span class="tm">${s.time ? '⏰ ' + fmtTime(s.time) : ''}${s.d && s.doneAt ? ' ✓ ' + fmtTime(s.doneAt) : ''}</span>` : '';
  const subsHTML = x.subs.map((s, i) => `<div class="srow"><button class="cb sm ${s.d ? 'on' : ''}" data-a="subToggle" data-id="${x.id}" data-i="${i}">✓</button><span class="${s.d ? 'dn' : ''}">${esc(s.t)}</span>${subInfo(s)}<button class="tb" data-a="subTime" data-id="${x.id}" data-i="${i}" title="${t('وقت التنفيذ')}">🕒</button><button class="x" data-a="subDel" data-id="${x.id}" data-i="${i}">×</button></div>`).join('');
  const add = ui.openSub === x.id
    ? `<div class="inl"><input id="subin" placeholder="${t('إضافة مهمة فرعية')}" data-enter="addSub" data-id="${x.id}"><button class="btn inl" data-a="addSub" data-id="${x.id}">${t('إضافة')}</button></div>`
    : `<button class="mini" data-a="openSub" data-id="${x.id}" title="${t('إضافة مهمة فرعية')}">+</button>`;
  return `<div class="task" data-tid="${x.id}"><div class="trow">
    <button class="cb ${x.done ? 'on' : ''}" data-a="toggle" data-id="${x.id}" aria-label="done">✓</button>
    <div class="tmain"><div class="ttl ${x.done ? 'dn' : ''}"><span class="pd p-${x.prio}"></span><span class="tt">${esc(x.title)}</span>${x.repeat && x.repeat !== 'none' ? '<span title="' + t(RP[x.repeat]) + '">🔁</span>' : ''}</div>
    <div class="meta"><span><i class="dot" style="background:${catColor(x.cat)}"></i> ${esc(catName(x.cat))}</span><span>${fmtShort(x.date)}</span>${x.mvFrom && !x.done ? `<span class="mvb" title="${t('نُقلت تلقائيًا من')} ${fmtShort(x.mvFrom)}">⏩ ${t('منقولة من')} ${fmtShort(x.mvFrom)} (${daysBetween(x.mvFrom, today())} ${t('يوم')})</span>` : ''}${timeInfo}${amt}${x.subs.length ? `<span>☑ ${sd}/${x.subs.length}</span>` : ''}${x.est ? `<span>⏳ ${x.est}${LANG === 'en' ? 'm' : 'د'}</span>` : ''}</div>
    ${x.subs.length ? `<div class="bar" style="height:5px"><i style="width:${Math.round(sd / x.subs.length * 100)}%"></i></div>` : ''}
    ${x.notes ? `<div class="meta">📝 ${esc(x.notes)}</div>` : ''}</div>
    <div class="tact">${future ? `<button data-a="toToday" data-id="${x.id}" title="${t('انقل لليوم')}">📌</button>` : ''}<button data-a="tmr" data-id="${x.id}" title="${t('بكرة')}">⏭️</button><button data-a="focusFor" data-id="${x.id}" title="${t('ركّز')}">🎯</button><button data-a="edit" data-id="${x.id}" title="${t('تعديل')}">✏️</button><button data-a="del" data-id="${x.id}" title="${t('حذف')}">🗑️</button></div></div>
    ${x.subs.length ? `<div class="subs">${subsHTML}</div>` : ''}<div class="addsub">${add}</div></div>`;
}

/* ============ الفلوس ============ */
const mb = s => { const d = pd(s); return [ds(new Date(d.getFullYear(), d.getMonth(), 1)), ds(new Date(d.getFullYear(), d.getMonth() + 1, 0))]; };
function allTx() {
  const a = [];
  S.tasks.forEach(x => { if (x.type !== 'none' && x.amount > 0 && (S.settings.moneyMode === 'all' || x.done)) a.push({id:x.id, src:'task', title:x.title, cat:x.cat, date:x.date, time:x.time || '', type:x.type, amount:x.amount, notes:x.notes || '', created:x.created || 0}); });
  (S.tx || []).forEach(x => a.push({id:x.id, src:'tx', title:x.title, cat:x.cat, date:x.date, time:x.time || '', type:x.type, amount:x.amount, notes:x.notes || '', created:x.created || 0}));
  return a;
}
function rangeStats(from, to, f = {}) {
  let tx = allTx().filter(x => x.date >= from && x.date <= to);
  if (f.type && f.type !== 'all') tx = tx.filter(x => x.type === f.type);
  if (f.cat && f.cat !== 'all') tx = tx.filter(x => x.cat === f.cat);
  if (f.q) { const q = f.q.toLowerCase(); tx = tx.filter(x => (x.title + ' ' + x.notes + ' ' + catName(x.cat) + ' ' + x.amount).toLowerCase().includes(q)); }
  let inc = 0, exp = 0; const byCat = {}, byCatIn = {};
  tx.forEach(x => { if (x.type === 'in') { inc += x.amount; byCatIn[x.cat] = (byCatIn[x.cat] || 0) + x.amount; } else { exp += x.amount; byCat[x.cat] = (byCat[x.cat] || 0) + x.amount; } });
  return {tx, inc, exp, bal:inc - exp, byCat, byCatIn};
}
function monthStats(m) { return rangeStats(m + '-01', m + '-31'); }

/* ---- صفحة المعاملات ---- */
const mIsMonth = () => { const [a, b] = mb(ui.mFrom); return a === ui.mFrom && b === ui.mTo; };
const mFilters = () => ({type:ui.mType, cat:ui.mCat, q:ui.mQ});
function moneyPage() {
  if (!ui.mFrom) { [ui.mFrom, ui.mTo] = mb(today()); }
  const en = LANG === 'en';
  $('#page').innerHTML = `
  <div class="card">
    <div class="datebar"><button class="ib" data-a="mPrev">${en ? '←' : '→'}</button><div class="dtxt" id="mTitle"></div><button class="ib" data-a="mNext">${en ? '→' : '←'}</button></div>
    <div class="row r2"><div><div class="lbl">${t('من تاريخ')}</div><input type="date" id="mf" value="${ui.mFrom}"></div><div><div class="lbl">${t('إلى تاريخ')}</div><input type="date" id="mt" value="${ui.mTo}"></div></div>
    <div class="row"><div class="seg" id="mtype">${[['all', 'الكل'], ['in', 'دخل'], ['out', 'مصروف']].map(([k, n]) => `<button data-a="mType" data-id="${k}" class="${ui.mType === k ? 'on ' + (k === 'all' ? '' : k) : ''}">${t(n)}</button>`).join('')}</div>
    <select id="mc"><option value="all">${t('كل الفئات')}</option>${S.cats.map(c => `<option value="${c.id}" ${ui.mCat === c.id ? 'selected' : ''}>${esc(catName(c.id))}</option>`).join('')}</select></div>
    <input id="mq" style="margin-top:8px" placeholder="${t('🔍 ابحث في المعاملات...')}" value="${esc(ui.mQ)}">
  </div>
  <div class="card" id="msum"></div>
  <button class="btn" data-a="txNew" style="margin-bottom:12px">+ ${t('معاملة جديدة')}</button>
  ${vtOn() ? `<button class="btn sec" data-a="vtOpen" style="margin-bottom:12px">🏦 ${t('جرد الخزينة')}</button>` : ''}
  <div id="mlist"></div>
  <div class="card" id="mcat"></div>
  <div class="card"><div class="sect">${t('تقرير المعاملات')}</div><div class="row"><button class="btn" data-a="mPdf">📄 ${t('تصدير PDF')}</button><button class="btn sec" data-a="mCsv">📊 ${t('تصدير Excel')}</button></div></div>`;
  renderMoneyPage();
}
function txRow(x) {
  const isT = x.src === 'task';
  return `<div class="txr"><i class="dot" style="background:${catColor(x.cat)}"></i><div class="txm"><div class="ttl"><span class="tt">${esc(x.title)}</span></div><div class="meta"><span>${esc(catName(x.cat))}</span>${x.time ? `<span>⏰ ${fmtTime(x.time)}</span>` : ''}${isT ? `<span>🔗 ${t('من مهمة')}</span>` : ''}${x.notes ? `<span>📝 ${esc(x.notes)}</span>` : ''}</div></div><b class="${x.type === 'in' ? 'in' : 'out'}">${x.type === 'in' ? '+' : '-'}${mh(x.amount)}</b><div class="tact" style="max-width:none;flex-wrap:nowrap"><button data-a="${isT ? 'edit' : 'txEdit'}" data-id="${x.id}">✏️</button>${isT ? '' : `<button data-a="txDel" data-id="${x.id}">🗑️</button>`}</div></div>`;
}
function renderMoneyPage() {
  if (!$('#msum')) return;
  const st = rangeStats(ui.mFrom, ui.mTo, mFilters()), single = mIsMonth();
  $('#mTitle').textContent = single ? fmtMonth(ui.mFrom) : fmtShort(ui.mFrom) + ' – ' + fmtShort(ui.mTo);
  const days = Math.max(1, Math.round((pd(ui.mTo) - pd(ui.mFrom)) / 86400000) + 1), B = S.settings.budget || 0;
  let sum = `<div class="mon"><div>${t('الدخل')}<b class="in">${mh(st.inc)} ${t('ج.م')}</b></div><div>${t('المصروف')}<b class="out">${mh(st.exp)} ${t('ج.م')}</b></div><div>${t('الرصيد')}<b>${mh(st.bal)} ${t('ج.م')}</b></div></div>
  <div class="prow" style="margin-top:10px"><span>${t('عدد المعاملات')}: ${st.tx.length}</span><span>${t('متوسط المصروف اليومي')}: ${mh(st.exp / days)} ${t('ج.م')}</span></div>`;
  if (single && B > 0 && ui.mType === 'all' && ui.mCat === 'all' && !ui.mQ) {
    const p = st.exp / B, cls = p >= 1 ? 'over' : p >= .8 ? 'warn' : '';
    sum += `<div class="prow" style="margin-top:10px"><span>${t('ميزانية')}: ${t('استهلكت')} ${Math.round(p * 100)}%</span><span>${t('فاضل')} ${mh(Math.max(0, B - st.exp))} ${t('ج.م')}</span></div><div class="bar ${cls}"><i style="width:${Math.min(100, p * 100)}%"></i></div>`;
  }
  $('#msum').innerHTML = sum;
  const byDay = {}; st.tx.forEach(x => (byDay[x.date] = byDay[x.date] || []).push(x));
  const dayKeys = Object.keys(byDay).sort().reverse();
  $('#mlist').innerHTML = dayKeys.length ? dayKeys.map(d => {
    const arr = byDay[d].sort((a, b) => (b.time || '').localeCompare(a.time || '') || (b.created || 0) - (a.created || 0));
    const net = arr.reduce((a, x) => a + (x.type === 'in' ? x.amount : -x.amount), 0);
    return `<div class="card"><div class="prow" style="margin-bottom:4px"><span>${fmtDate(d)}</span><span class="${net >= 0 ? 'in' : 'out'}">${mh(net)}</span></div>${arr.map(txRow).join('')}</div>`;
  }).join('') : `<div class="empty">💰<br>${t('مفيش معاملات في الفترة دي')}</div>`;
  const bars = (obj, tot) => Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([id, v]) => { const p = tot ? Math.round(v / tot * 100) : 0; return `<div style="margin:8px 0"><div class="prow"><span><i class="dot" style="background:${catColor(id)}"></i> ${esc(catName(id))}</span><span>${mh(v)} ${t('ج.م')} (${p}%)</span></div><div class="bar" style="height:6px"><i style="width:${p}%;background:${catColor(id)}"></i></div></div>`; }).join('');
  let cb = '';
  if (st.exp > 0) cb += `<div class="sect">${t('المصاريف حسب الفئة')}</div>` + bars(st.byCat, st.exp);
  if (st.inc > 0) cb += `<div class="sect" style="margin-top:14px">${t('الدخل حسب الفئة')}</div>` + bars(st.byCatIn, st.inc);
  if (single && st.tx.length) cb += `<button class="link" data-a="chart">${ui.chart ? t('إخفاء الرسم البياني') : t('عرض الرسم البياني')}</button>` + (ui.chart ? chartsHTML(ui.mFrom.slice(0, 7), st) : '');
  $('#mcat').innerHTML = cb; $('#mcat').hidden = !cb;
}
function txModal(id) {
  const x = id ? (S.tx || []).find(y => y.id === id) : null;
  const dflt = {type:'out', amount:'', title:'', cat:(ui.mCat !== 'all' && cat(ui.mCat)) ? ui.mCat : S.cats[0].id, date:(today() >= ui.mFrom && today() <= ui.mTo) ? today() : ui.mTo, time:'', notes:''};
  const v = x || dflt; ui.xType = v.type;
  openModal(id ? t('تعديل المعاملة') : t('معاملة جديدة'), `
  <div class="seg" id="xtype"><button data-a="xType" data-id="out" class="${v.type === 'out' ? 'on out' : ''}">${t('مصروف -')}</button><button data-a="xType" data-id="in" class="${v.type === 'in' ? 'on in' : ''}">${t('دخل +')}</button></div>
  <div class="lbl">${t('المبلغ')} (${t('ج.م')})</div><input id="xa" inputmode="decimal" value="${v.amount}">
  <div class="lbl">${t('الوصف')}</div><input id="xd" value="${esc(v.title)}">
  <div class="row"><div><div class="lbl">${t('الفئة')}</div><select id="xc">${S.cats.map(c => `<option value="${c.id}" ${c.id === v.cat ? 'selected' : ''}>${esc(catName(c.id))}</option>`).join('')}</select></div><div><div class="lbl">${t('التاريخ')}</div><input type="date" id="xdt" value="${v.date}"></div></div>
  <div class="row"><div><div class="lbl">⏰ ${t('الوقت (اختياري)')}</div><input type="time" id="xtm" value="${esc(v.time || '')}"></div></div>
  <div class="lbl">${t('ملاحظات')}</div><input id="xn" value="${esc(v.notes || '')}">
  <div class="row"><button class="btn" data-a="txSave" data-id="${id || ''}">${t('حفظ')}</button><button class="btn sec" data-a="closeModal">${t('إلغاء')}</button></div>`);
  setTimeout(() => $('#xa') && $('#xa').focus(), 60);
}
function txSave(id) {
  const amt = Math.abs(parseFloat(latin($('#xa').value))); if (!amt) { $('#xa').focus(); return toast('اكتب المبلغ'); }
  const type = ui.xType === 'in' ? 'in' : 'out';
  const o = {title:$('#xd').value.trim() || (type === 'in' ? 'دخل' : 'مصروف'), cat:$('#xc').value, date:$('#xdt').value || today(), time:$('#xtm').value || '', type, amount:amt, notes:$('#xn').value.trim()};
  if (!S.tx) S.tx = [];
  if (id) Object.assign(S.tx.find(y => y.id === id), o); else S.tx.push({id:uid(), created:Date.now(), ...o});
  save(); closeModal(); renderMoneyPage(); toast('تم الحفظ');
}
function txDel(id) { if (!confirm(LANG === 'en' ? 'Delete this entry?' : 'حذف المعاملة دي؟')) return; const dx = S.tx.find(y => y.id === id); if (dx) trashAdd('tx', dx, dx.title + ' — ' + dx.amount); S.tx = S.tx.filter(y => y.id !== id); save(); renderMoneyPage(); toast('تم الحذف'); }
const txSorted = st => st.tx.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '') || (a.created || 0) - (b.created || 0));
function txCSV(st) {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'; let run = 0;
  const head = ['التاريخ', 'الوقت', 'الوصف', 'الفئة', 'النوع', 'المبلغ', 'الرصيد التراكمي', 'المصدر', 'ملاحظات'];
  const rows = txSorted(st).map(x => { const v = x.type === 'in' ? x.amount : -x.amount; run += v; return [x.date, x.time, x.title, catName(x.cat), x.type === 'in' ? 'دخل' : 'مصروف', v, run, x.src === 'task' ? 'مهمة' : 'معاملة', x.notes].map(q).join(','); });
  rows.push(['', '', 'إجمالي الدخل', '', '', st.inc].map(q).join(','), ['', '', 'إجمالي المصروف', '', '', -st.exp].map(q).join(','), ['', '', 'الرصيد', '', '', st.bal].map(q).join(','));
  return '﻿' + [head.map(q).join(','), ...rows].join('\r\n');
}
function printHTML(html) {
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; document.body.appendChild(f);
  f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('تعذّر الطباعة'); } setTimeout(() => f.remove(), 60000); }, 350);
}
function txPdf() {
  const st = rangeStats(ui.mFrom, ui.mTo, mFilters()), rtl = LANG !== 'en', num = n => `<bdi dir="ltr">${money(n)}</bdi>`; let run = 0;
  const rows = txSorted(st).map((x, i) => { const v = x.type === 'in' ? x.amount : -x.amount; run += v; return `<tr><td>${i + 1}</td><td><bdi dir="ltr">${x.date}${x.time ? ' ' + x.time : ''}</bdi></td><td>${esc(x.title)}${x.notes ? '<br><small>' + esc(x.notes) + '</small>' : ''}</td><td>${esc(catName(x.cat))}</td><td class="${v >= 0 ? 'i' : 'o'}">${num(v)}</td><td>${num(run)}</td></tr>`; }).join('');
  const catRows = (obj, tot) => Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([id, v]) => `<tr><td>${esc(catName(id))}</td><td>${num(v)}</td><td><bdi dir="ltr">${tot ? Math.round(v / tot * 100) : 0}%</bdi></td></tr>`).join('');
  const fl = [ui.mType !== 'all' ? (ui.mType === 'in' ? t('دخل') : t('مصروف')) : '', ui.mCat !== 'all' ? catName(ui.mCat) : '', ui.mQ ? '“' + ui.mQ + '”' : ''].filter(Boolean).map(esc).join(' | ');
  printHTML(`<!DOCTYPE html><html lang="${LANG}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${t('تقرير المعاملات المالية')}</title><style>body{font-family:Tahoma,"Segoe UI",Arial,sans-serif;padding:24px;color:#111}h1{color:#0f766e;margin:0 0 4px}h3{margin:18px 0 4px;color:#0f766e}table{width:100%;border-collapse:collapse;margin-top:8px;font-size:13.5px}th,td{border:1px solid #cbd5d1;padding:5px 8px;text-align:${rtl ? 'right' : 'left'}}th{background:#e6f4f1}.i{color:#15803d}.o{color:#b91c1c}.s{display:flex;gap:24px;margin-top:12px;font-weight:700;flex-wrap:wrap}small{color:#555}tr{page-break-inside:avoid}@page{margin:14mm}</style></head><body>
  <h1>${t('تقرير المعاملات المالية')}</h1><small>${t('برنامج منجز بواسطة شريف رمضان')}</small>
  <p>${t('الفترة')}: <bdi dir="ltr">${ui.mFrom} → ${ui.mTo}</bdi>${fl ? ' &nbsp;|&nbsp; ' + fl : ''}</p>
  <div class="s"><span>${t('إجمالي الدخل')}: ${num(st.inc)} ${t('ج.م')}</span><span>${t('إجمالي المصروف')}: ${num(-st.exp)} ${t('ج.م')}</span><span>${t('الرصيد')}: ${num(st.bal)} ${t('ج.م')}</span><span>${t('عدد المعاملات')}: ${st.tx.length}</span></div>
  ${st.exp > 0 ? `<h3>${t('المصاريف حسب الفئة')}</h3><table><tr><th>${t('الفئة')}</th><th>${t('المبلغ')}</th><th>%</th></tr>${catRows(st.byCat, st.exp)}</table>` : ''}
  ${st.inc > 0 ? `<h3>${t('الدخل حسب الفئة')}</h3><table><tr><th>${t('الفئة')}</th><th>${t('المبلغ')}</th><th>%</th></tr>${catRows(st.byCatIn, st.inc)}</table>` : ''}
  <h3>${t('تفاصيل المعاملات')}</h3><table><tr><th>#</th><th>${t('التاريخ')}</th><th>${t('الوصف')}</th><th>${t('الفئة')}</th><th>${t('المبلغ')}</th><th>${t('الرصيد التراكمي')}</th></tr>${rows}</table></body></html>`);
}

function moneyHTML() {
  const m = ui.date.slice(0, 7), st = monthStats(m), B = S.settings.budget || 0;
  let h = `<div class="mon"><div>${t('الدخل')}<b class="in">${mh(st.inc)} ${t('ج.م')}</b></div><div>${t('المصروف')}<b class="out">${mh(st.exp)} ${t('ج.م')}</b></div><div>${t('الرصيد')}<b>${mh(st.bal)} ${t('ج.م')}</b></div></div>`;
  if (B > 0) {
    const p = st.exp / B, cls = p >= 1 ? 'over' : p >= .8 ? 'warn' : '';
    h += `<div class="prow" style="margin-top:12px"><span>${t('ميزانية')} ${fmtMonth(ui.date).split(' ')[0]}: ${t('استهلكت')} ${Math.round(p * 100)}%</span><span>${t('فاضل')} ${mh(Math.max(0, B - st.exp))} ${t('ج.م')}</span></div><div class="bar ${cls}"><i style="width:${Math.min(100, p * 100)}%"></i></div>`;
    if (p >= 1) h += `<div class="alert o">⛔ ${t('تنبيه: عديت الميزانية')}</div>`; else if (p >= .8) h += `<div class="alert w">⚠️ ${t('تنبيه: قربت تخلص الميزانية')}</div>`;
  }
  S.cats.forEach(c => {
    const cb = +S.settings.catBudgets[c.id] || 0; if (!cb) return;
    const sp = st.byCat[c.id] || 0, p = sp / cb; if (p < .8) return;
    h += `<div class="alert ${p >= 1 ? 'o' : 'w'}">${p >= 1 ? '⛔' : '⚠️'} ${esc(catName(c.id))}: ${Math.round(p * 100)}% (${mh(sp)}/${mh(cb)})</div>`;
  });
  h += `<button class="link" data-a="chart">${ui.chart ? t('إخفاء الرسم البياني') : t('عرض الرسم البياني')}</button> &nbsp; <button class="link" data-a="page" data-id="money">${t('فتح قسم المعاملات')} ←</button>`;
  if (ui.chart) h += chartsHTML(m, st);
  return h;
}
function chartsHTML(m, st) {
  let h = `<div class="chartbox"><div class="lbl">${t('المصاريف حسب الفئة')}</div>`;
  const ent = Object.entries(st.byCat).filter(e => e[1] > 0), tot = ent.reduce((a, e) => a + e[1], 0);
  if (!tot) h += `<div class="empty">${t('مفيش مصاريف')}</div>`;
  else {
    let a0 = -Math.PI / 2, paths = '';
    if (ent.length === 1) paths = `<circle cx="80" cy="80" r="70" fill="${catColor(ent[0][0])}"/>`;
    else ent.forEach(([id, v]) => {
      const a1 = a0 + v / tot * Math.PI * 2, x0 = 80 + 70 * Math.cos(a0), y0 = 80 + 70 * Math.sin(a0), x1 = 80 + 70 * Math.cos(a1), y1 = 80 + 70 * Math.sin(a1);
      paths += `<path d="M80 80L${x0.toFixed(2)} ${y0.toFixed(2)}A70 70 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z" fill="${catColor(id)}"/>`; a0 = a1;
    });
    h += `<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;justify-content:center"><svg width="160" height="160" viewBox="0 0 160 160">${paths}<circle cx="80" cy="80" r="34" fill="var(--card)"/></svg><div class="legend" style="flex-direction:column">${ent.map(([id, v]) => `<span><i class="dot" style="background:${catColor(id)}"></i> ${esc(catName(id))} — ${mh(v)} (${Math.round(v / tot * 100)}%)</span>`).join('')}</div></div>`;
  }
  const [y, mo] = m.split('-').map(Number), days = new Date(y, mo, 0).getDate(), inc = Array(days).fill(0), exp = Array(days).fill(0);
  st.tx.forEach(x => { const d = +x.date.slice(8, 10) - 1; (x.type === 'in' ? inc : exp)[d] += x.amount; });
  for (let i = 1; i < days; i++) { inc[i] += inc[i - 1]; exp[i] += exp[i - 1]; }
  const mx = Math.max(1, ...inc, ...exp), W = 320, H = 140, px = i => 10 + i / Math.max(1, days - 1) * (W - 20), py = v => H - 10 - v / mx * (H - 24);
  const pl = (arr, c) => `<polyline fill="none" stroke="${c}" stroke-width="2.5" points="${arr.map((v, i) => px(i).toFixed(1) + ',' + py(v).toFixed(1)).join(' ')}"/>`;
  h += `<div class="lbl">${t('الدخل والمصروف خلال الشهر')}</div><svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:420px;direction:ltr"><line x1="10" y1="${H - 10}" x2="${W - 10}" y2="${H - 10}" stroke="var(--bd)"/>${pl(inc, '#16a34a')}${pl(exp, '#dc2626')}</svg><div class="legend"><span><i class="dot" style="background:#16a34a"></i> ${t('الدخل')} ${mh(inc[days - 1])}</span><span><i class="dot" style="background:#dc2626"></i> ${t('المصروف')} ${mh(exp[days - 1])}</span></div></div>`;
  return h;
}

/* ============ الصفحة الرئيسية ============ */
function streak() {
  const days = new Set(S.tasks.filter(x => x.done).map(x => x.doneDay || x.date));
  let d = today(), n = 0; if (!days.has(d)) d = addDays(d, -1);
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
function renderProg() {
  let a = S.tasks.filter(x => x.date === ui.date); if (ui.cat !== 'all') a = a.filter(x => x.cat === ui.cat);
  const d = a.filter(x => x.done).length, p = a.length ? Math.round(d / a.length * 100) : 0;
  $('#prog').innerHTML = `<div class="prow"><span>${t('أنجزت')} ${d} ${t('من')} ${a.length} ${t('مهام')} - ${p}%</span><span>🔥 ${t('سلسلة الإنجاز')}: ${streak()} ${t('أيام')}</span></div><div class="bar"><i style="width:${p}%"></i></div>`;
}
function renderCats() {
  $('#cats').innerHTML = [{id:'all', name:'الكل', color:'#94a3b8'}, ...S.cats].map(c => `<button class="cat ${ui.cat === c.id ? 'on' : ''}" data-a="catSel" data-id="${c.id}">${c.id !== 'all' ? `<i class="dot" style="background:${c.color}"></i>` : ''}${c.id === 'all' ? t('الكل') : esc(catName(c.id))}</button>`).join('') + `<button class="cat" data-a="addCat" title="${t('فئة جديدة')}">+</button>`;
}
function keepScroll(fn, id) {
  const y = window.scrollY, el = id ? document.querySelector('#list [data-tid="' + id + '"]') : null, top = el ? el.getBoundingClientRect().top : null;
  fn();
  const e2 = id ? document.querySelector('#list [data-tid="' + id + '"]') : null;
  if (e2 && top !== null) window.scrollBy(0, e2.getBoundingClientRect().top - top); else window.scrollTo(0, y);
}
function renderList() {
  if (ui.agenda) $('#list').innerHTML = agendaHTML();
  else { const a = visibleTasks(); $('#list').innerHTML = a.length ? a.map(taskHTML).join('') : `<div class="empty">📭<br>${t('مفيش مهام هنا')}</div>`; }
  document.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('on', !ui.agenda && b.dataset.filter === ui.filter));
  const ab = $('#agBtn'); if (ab) ab.classList.toggle('on', !!ui.agenda);
}
function renderMoney() { $('#money').innerHTML = moneyHTML(); }
function renderDateBar() {
  const isT = ui.date === today(), en = LANG === 'en';
  $('#datebar').innerHTML = `<button class="ib" data-a="prevDay">${en ? '←' : '→'}</button><div class="dtxt">${fmtDate(ui.date)}</div><button class="ib" data-a="nextDay">${en ? '→' : '←'}</button>
    ${isT ? '' : `<button class="chip" data-a="goToday">${t('اليوم')}</button>`}<button class="ib" data-a="pickDate">📅</button><input type="date" id="dp" value="${ui.date}" style="position:absolute;opacity:0;pointer-events:none;width:1px;height:1px"><button class="chip ${fo.running ? 'run' : ''}" id="fchip" data-a="focusOpen">⏱️ ${fmtClock(focusRemaining())}</button>`;
}
function syncDateInputs() { const n = $('#nd'); if (n) n.value = ui.date; }
function refreshHome(id) { if (ui.page !== 'home') return; keepScroll(() => { renderDateBar(); renderCats(); renderProg(); renderList(); renderMoney(); fillCatSelect(); }, id); }
function fillCatSelect() {
  const s = $('#nc'); if (!s) return; const cur = s.value;
  s.innerHTML = S.cats.map(c => `<option value="${c.id}">${esc(catName(c.id))}</option>`).join('');
  s.value = S.cats.some(c => c.id === cur) ? cur : workCatId();
}
function setDate(d) { ui.date = d; syncDateInputs(); refreshHome(); }
function homePage() {
  $('#page').innerHTML = `
  <div class="card datebar" id="datebar" style="position:relative"></div>
  <div class="cats" id="cats"></div>
  <div class="card" id="prog"></div>
  <button class="btn" data-a="addOpen" style="margin-bottom:12px;font-size:17px;min-height:52px">➕ ${t('مهمة جديدة')}</button>
  <input id="sq" placeholder="${t('🔍 ابحث في مهامك...')}" value="${esc(ui.q)}">
  <div class="filters">${[['day', 'اليوم'], ['all', 'الكل'], ['pending', 'المعلقة'], ['done', 'المكتملة'], ['future', 'المستقبلية']].map(f => `<button data-a="filter" data-filter="${f[0]}" data-id="${f[0]}">${t(f[1])}</button>`).join('')}<button data-a="agenda" id="agBtn" class="${ui.agenda ? 'on' : ''}">🕒 ${t('أجندة')}</button></div>
  <div id="list" style="margin-top:10px"></div>
  <div class="card" id="money"></div>`;
  refreshHome();
}

/* ============ التعديل ============ */
function editModal(id) {
  const x = T(id);
  openModal(t('تعديل المهمة'), `<div class="lbl">${t('عنوان المهمة')}</div><input id="et" value="${esc(x.title)}">
  <div class="row"><div><div class="lbl">${t('الفئة')}</div><select id="ec">${S.cats.map(c => `<option value="${c.id}" ${c.id === x.cat ? 'selected' : ''}>${esc(catName(c.id))}</option>`).join('')}</select></div><div><div class="lbl">${t('التاريخ')}</div><input type="date" id="ed" value="${x.date}"></div></div>
  <div class="row"><div><div class="lbl">⏰ ${t('وقت التنفيذ (اختياري)')}</div><input type="time" id="etm" value="${esc(x.time || '')}"></div><div><div class="lbl">🔔 ${t('التنبيه')}</div><select id="erm">${remOptions(x.remind)}</select></div></div>
  <div class="row"><div><div class="lbl">${t('الأولوية')}</div><select id="ep">${['h', 'm', 'l'].map(p => `<option value="${p}" ${x.prio === p ? 'selected' : ''}>${t(PR[p])}</option>`).join('')}</select></div><div><div class="lbl">${t('الوقت المقدر (دقائق)')}</div><input id="ee" inputmode="numeric" value="${x.est || ''}"></div></div>
  <div class="row"><div><div class="lbl">${t('المبلغ')}</div><input id="ea" inputmode="decimal" value="${x.amount || ''}"></div><div><div class="lbl">${t('النوع')}</div><select id="ey"><option value="none" ${x.type === 'none' ? 'selected' : ''}>${t('بدون فلوس')}</option><option value="in" ${x.type === 'in' ? 'selected' : ''}>${t('دخل +')}</option><option value="out" ${x.type === 'out' ? 'selected' : ''}>${t('مصروف -')}</option></select></div></div>
  <div class="lbl">${t('المهام الفرعية')} — ${t('كل مهمة في سطر، والوقت اختياري في آخر السطر مثال')}: <bdi dir="ltr">14:30</bdi></div><textarea id="es" rows="4">${esc(x.subs.map(s => s.t + (s.time ? ' ' + s.time : '')).join('\n'))}</textarea>
  <div class="lbl">${t('التكرار')}</div><select id="er">${Object.keys(RP).map(k => `<option value="${k}" ${x.repeat === k || (!x.repeat && k === 'none') ? 'selected' : ''}>${t(RP[k])}</option>`).join('')}</select>
  <div class="lbl">${t('ملاحظات')}</div><textarea id="eo" rows="2">${esc(x.notes || '')}</textarea>
  <div class="row"><button class="btn" data-a="saveEdit" data-id="${id}">${t('حفظ')}</button><button class="btn sec" data-a="closeModal">${t('إلغاء')}</button></div>`);
}
function saveEdit(id) {
  const x = T(id); const title = $('#et').value.trim(); if (!title) return;
  const tm = $('#etm').value || '', rm = $('#erm').value;
  if (rm !== '' && !tm) { $('#etm').focus(); return toast('حدد وقت المهمة عشان التنبيه'); }
  const oldKey = [x.date, x.time, x.remind].join('|'), oldDate = x.date;
  x.title = title; x.cat = $('#ec').value; x.date = $('#ed').value || x.date; x.prio = $('#ep').value; x.est = parseInt(latin($('#ee').value)) || 0;
  x.amount = Math.abs(parseFloat(latin($('#ea').value))) || 0; x.type = x.amount > 0 ? ($('#ey').value === 'none' ? 'out' : $('#ey').value) : 'none';
  const old = x.subs, ns = parseSubs($('#es').value, true);
  x.subs = ns.map(s => { const o = old.find(o => o.t === s.t); return {t:s.t, d:o ? !!o.d : false, time:s.time || '', doneAt:o ? (o.doneAt || '') : ''}; });
  x.time = tm; x.remind = rm === '' ? null : Number(rm); if (x.date !== oldDate) delete x.mvFrom;
  if ([x.date, x.time, x.remind].join('|') !== oldKey) { x.reminded = false; x.snooze = null; }
  if (rm !== '') askNotifPerm();
  const r = $('#er').value; if (r !== x.repeat) { x.repeat = r; x.nextDue = r !== 'none' ? nextOcc(r, x.date) : null; }
  x.notes = $('#eo').value.trim(); if (x.subs.length) syncDone(x);
  save(); closeModal(); ensureRecurring(); refreshCurrent();
}
function refreshCurrent() { if (ui.page === 'home') refreshHome(); else if (ui.page === 'money') renderMoneyPage(); }

/* ============ التركيز ============ */
const fo = {mode:'work', running:false, endAt:0, left:25 * 60, startedAt:0, taskId:'', timer:null};
const fmtClock = s => pad(Math.floor(s / 60)) + ':' + pad(s % 60);
function focusRemaining() { return fo.running ? Math.max(0, Math.round((fo.endAt - Date.now()) / 1000)) : fo.left; }
function creditFocus() {
  if (fo.mode === 'work' && fo.startedAt) {
    const sec = Math.round((Date.now() - fo.startedAt) / 1000);
    if (sec > 0) { S.focusLog[today()] = (S.focusLog[today()] || 0) + sec; save(); }
  }
  fo.startedAt = 0;
}
function focusStart() {
  if (fo.running) return; fo.running = true; fo.endAt = Date.now() + fo.left * 1000; fo.startedAt = Date.now();
  try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {}
  clearInterval(fo.timer); fo.timer = setInterval(focusTick, 500); focusUI();
}
function focusPause() { if (!fo.running) return; fo.left = focusRemaining(); fo.running = false; clearInterval(fo.timer); creditFocus(); focusUI(); }
function focusReset() { if (fo.running) { fo.running = false; clearInterval(fo.timer); creditFocus(); } fo.left = (fo.mode === 'work' ? 25 : 5) * 60; focusUI(); }
function focusTick() {
  const r = focusRemaining(); if (r > 0) { focusUI(); return; }
  fo.running = false; clearInterval(fo.timer); creditFocus();
  const wasWork = fo.mode === 'work', msg = wasWork ? 'انتهت جلسة التركيز، خد استراحة' : 'انتهت الاستراحة، يلا نركز';
  fo.mode = wasWork ? 'break' : 'work'; fo.left = (fo.mode === 'work' ? 25 : 5) * 60;
  beep(); try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {}
  try { if ('Notification' in window && Notification.permission === 'granted') new Notification(t('منجز'), {body:t(msg), icon:'icon-192.png'}); } catch (e) {}
  focusUI(); toast(msg);
}
function beep() {
  try { const c = new (window.AudioContext || window.webkitAudioContext)(); [0, .35, .7].forEach(d => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(.2, c.currentTime + d); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + d + .3); o.start(c.currentTime + d); o.stop(c.currentTime + d + .3); }); } catch (e) {}
}
function focusUI() {
  const chip = $('#fchip'); if (chip) { chip.textContent = '⏱️ ' + fmtClock(focusRemaining()); chip.classList.toggle('run', fo.running); }
  const tm = $('#ftime'); if (!tm) return;
  tm.textContent = fmtClock(focusRemaining());
  $('#fmode').textContent = fo.mode === 'work' ? '🎯 ' + t('تركيز') : '☕ ' + t('استراحة');
  $('#fgo').textContent = fo.running ? t('إيقاف') : t('بدء');
  const total = (fo.mode === 'work' ? 25 : 5) * 60; $('#fbar').style.width = (100 - focusRemaining() / total * 100) + '%';
}
function focusModal() {
  const opts = `<option value="">${t('بدون مهمة محددة')}</option>` + S.tasks.filter(x => !x.done && x.date <= today()).sort((a, b) => prioRank[a.prio] - prioRank[b.prio]).map(x => `<option value="${x.id}" ${x.id === fo.taskId ? 'selected' : ''}>${esc(x.title)}</option>`).join('');
  openModal('⏱️ ' + t('وقت التركيز'), `<div style="text-align:center"><div id="fmode" style="font-weight:700;color:var(--pri)"></div><div id="ftime" style="font-size:64px;font-weight:800;font-variant-numeric:tabular-nums;direction:ltr"></div><div class="bar"><i id="fbar" style="width:0"></i></div></div>
  <div class="lbl">${t('المهمة')}</div><select id="ftask">${opts}</select>
  <div class="row"><button class="btn" id="fgo" data-a="focusGo"></button><button class="btn sec" data-a="focusReset">${t('إعادة')}</button></div>
  <p style="text-align:center;color:var(--mut)">${t('ساعات التركيز اليوم')}: <b>${hm(S.focusLog[today()] || 0)}</b></p>`);
  focusUI();
}

/* ============ الإنجازات والتقارير ============ */
function achPage() {
  if (!ui.aFrom) { const n = today(); ui.aFrom = n.slice(0, 8) + '01'; ui.aTo = ds(new Date(pd(n).getFullYear(), pd(n).getMonth() + 1, 0)); }
  $('#page').innerHTML = `<div class="card"><div class="datebar"><button class="ib" data-a="calPrev">${LANG === 'en' ? '←' : '→'}</button><div class="dtxt">${fmtMonth(ui.calMonth)}</div><button class="ib" data-a="calNext">${LANG === 'en' ? '→' : '←'}</button></div><div class="cal" id="cal" style="margin-top:10px"></div></div>
  <div class="card"><div class="sect">${t('المهام المنجزة')}</div>
    <div class="row"><select id="ac"><option value="all">${t('الكل')}</option>${S.cats.map(c => `<option value="${c.id}" ${ui.aCat === c.id ? 'selected' : ''}>${esc(catName(c.id))}</option>`).join('')}</select></div>
    <div class="row"><div><div class="lbl">${t('من تاريخ')}</div><input type="date" id="af" value="${ui.aFrom}"></div><div><div class="lbl">${t('إلى تاريخ')}</div><input type="date" id="at" value="${ui.aTo}"></div></div>
    <div id="astats" style="margin-top:10px"></div><div id="alist"></div>
    <div class="row"><button class="btn" data-a="expPdf">📄 ${t('تصدير PDF')}</button><button class="btn sec" data-a="expCsv">📊 ${t('تصدير Excel')}</button></div></div>`;
  renderCal(); renderAch();
}
function renderCal() {
  const m = ui.calMonth.slice(0, 7), [y, mo] = m.split('-').map(Number), days = new Date(y, mo, 0).getDate(), first = (new Date(y, mo - 1, 1).getDay() + 1) % 7;
  const done = {}; S.tasks.forEach(x => { if (x.done) { const d = x.doneDay || x.date; done[d] = (done[d] || 0) + 1; } });
  const wk = Array.from({length:7}, (_, i) => new Intl.DateTimeFormat(loc(), {weekday:'narrow'}).format(new Date(2024, 0, 6 + i)));
  let h = wk.map(w => `<div class="h">${w}</div>`).join('') + '<div class="d e"></div>'.repeat(first);
  for (let d = 1; d <= days; d++) { const k = m + '-' + pad(d); h += `<button class="d ${done[k] ? 'g' : ''} ${k === today() ? 't' : ''}" data-a="calDay" data-id="${k}">${d}</button>`; }
  $('#cal').innerHTML = h;
}
function periodTasks() { return S.tasks.filter(x => x.date >= ui.aFrom && x.date <= ui.aTo && (ui.aCat === 'all' || x.cat === ui.aCat)); }
function renderAch() {
  const all = periodTasks(), a = all.filter(x => x.done).sort((x, y) => y.date.localeCompare(x.date));
  let inc = 0, exp = 0; all.filter(x => x.type !== 'none' && (S.settings.moneyMode === 'all' || x.done)).forEach(x => x.type === 'in' ? inc += x.amount : exp += x.amount);
  let fs = 0; Object.entries(S.focusLog).forEach(([d, s]) => { if (d >= ui.aFrom && d <= ui.aTo) fs += s; });
  $('#astats').innerHTML = `<div class="hl"><span>✅ ${t('المهام المنجزة')}</span><b>${a.length} / ${all.length}</b></div><div class="hl"><span>${t('إجمالي الدخل')}</span><b class="in">${mh(inc)} ${t('ج.م')}</b></div><div class="hl"><span>${t('إجمالي المصروف')}</span><b class="out">${mh(exp)} ${t('ج.م')}</b></div><div class="hl"><span>${t('الرصيد')}</span><b>${mh(inc - exp)} ${t('ج.م')}</b></div><div class="hl"><span>⏱️ ${t('ساعات التركيز اليوم')}</span><b>${hm(S.focusLog[today()] || 0)}</b></div><div class="hl"><span>⏱️ ${t('ساعات التركيز في الفترة')}</span><b>${hm(fs)}</b></div>`;
  $('#alist').innerHTML = a.length ? `<div style="margin-top:8px">${a.slice(0, 200).map(x => `<div class="hl"><span><i class="dot" style="background:${catColor(x.cat)}"></i> ${esc(x.title)}</span><small class="mut">${fmtShort(x.date)}</small></div>`).join('')}</div>` : `<div class="empty">${t('مفيش مهام هنا')}</div>`;
}
function tasksCSV(list) {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const head = ['العنوان', 'الفئة', 'التاريخ', 'الحالة', 'الأولوية', 'النوع', 'المبلغ', 'المهام الفرعية', 'ملاحظات'];
  const rows = list.map(x => [x.title, catName(x.cat), x.date, x.done ? 'مكتملة' : 'معلقة', PR[x.prio], x.type === 'in' ? 'دخل' : x.type === 'out' ? 'مصروف' : '', x.type === 'out' ? -x.amount : (x.type === 'in' ? x.amount : ''), x.subs.map(s => (s.d ? '✓' : '○') + s.t).join(' | '), x.notes || ''].map(q).join(','));
  return '\uFEFF' + [head.map(q).join(','), ...rows].join('\r\n');
}
function download(name, text, type) {
  const b = new Blob([text], {type}), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}
function expCsv(all) { download('munjez-' + today() + '.csv', tasksCSV(all ? S.tasks : periodTasks()), 'text/csv;charset=utf-8'); }
function expPdf() {
  const list = periodTasks().sort((a, b) => a.date.localeCompare(b.date));
  let inc = 0, exp = 0; list.filter(x => x.type !== 'none' && (S.settings.moneyMode === 'all' || x.done)).forEach(x => x.type === 'in' ? inc += x.amount : exp += x.amount);
  const rtl = LANG !== 'en', num = n => `<bdi dir="ltr">${money(n)}</bdi>`;
  const html = `<!DOCTYPE html><html lang="${LANG}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${t('تقرير منجز')}</title><style>body{font-family:Tahoma,"Segoe UI",Arial,sans-serif;padding:24px;color:#111}h1{color:#0f766e;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:14px;font-size:14px}th,td{border:1px solid #cbd5d1;padding:6px 8px;text-align:${rtl ? 'right' : 'left'}}th{background:#e6f4f1}.s{display:flex;gap:24px;margin-top:14px;font-weight:700}small{color:#555}@page{margin:14mm}</style></head><body>
  <h1>${t('تقرير منجز')}</h1><small>${t('برنامج منجز بواسطة شريف رمضان')}</small>
  <p>${t('الفترة')}: <bdi dir="ltr">${ui.aFrom} → ${ui.aTo}</bdi> &nbsp;|&nbsp; ${t('الفئة')}: ${ui.aCat === 'all' ? t('الكل') : esc(catName(ui.aCat))}</p>
  <table><tr><th>#</th><th>${t('المهمة')}</th><th>${t('الفئة')}</th><th>${t('التاريخ')}</th><th>${t('الحالة')}</th><th>${t('المبلغ')}</th></tr>
  ${list.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.title)}</td><td>${esc(catName(x.cat))}</td><td><bdi dir="ltr">${x.date}</bdi></td><td>${x.done ? t('مكتملة') : t('معلقة')}</td><td>${x.type === 'none' || !x.amount ? '' : num(x.type === 'out' ? -x.amount : x.amount)}</td></tr>`).join('')}</table>
  <div class="s"><span>${t('إجمالي الدخل')}: ${num(inc)} ${t('ج.م')}</span><span>${t('إجمالي المصروف')}: ${num(-exp)} ${t('ج.م')}</span><span>${t('الرصيد')}: ${num(inc - exp)} ${t('ج.م')}</span></div></body></html>`;
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; document.body.appendChild(f);
  f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('تعذّر الطباعة'); } setTimeout(() => f.remove(), 60000); }, 350);
}

