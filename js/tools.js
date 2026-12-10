'use strict';
/* ============ الاستيراد ============ */
const normTime = v => { const m = latin(v ?? '').trim().match(/^(\d{1,2}):(\d{2})/); return m && +m[1] < 24 && +m[2] < 60 ? pad(+m[1]) + ':' + m[2] : ''; };
const latin = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
function normDate(v) {
  if (v == null || v === '') return today();
  if (v instanceof Date) return isNaN(v) ? today() : ds(v);
  if (typeof v === 'number') { if (v > 1e11) return ds(new Date(v)); if (v > 20000 && v < 80000) return ds(new Date(Math.round((v - 25569) * 86400000) + new Date().getTimezoneOffset() * 60000)); }
  const s = latin(v).trim(); let m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/); if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/); if (m) return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  const d = new Date(s); return isNaN(d) ? today() : ds(d);
}
const truthy = v => v === true || /^(true|1|yes|y|done|نعم|مكتمل|مكتملة|تم|✓|x)$/i.test(String(v ?? '').trim());
function pick(o, ...keys) { for (const k of keys) if (o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k]; return undefined; }
function normTask(o) {
  if (typeof o === 'string') o = {title:o};
  const title = pick(o, 'title', 'text', 'name', 'task', 'العنوان', 'المهمة', 'عنوان'); if (!title) return null;
  const rawAmt = pick(o, 'amount', 'money', 'المبلغ'); let amount = parseFloat(latin(rawAmt)) || 0;
  let ty = String(pick(o, 'type', 'amountType', 'النوع') ?? '').toLowerCase(), type = 'none';
  if (/income|^in$|دخل|\+/.test(ty)) type = 'in'; else if (/expense|^out$|مصروف|-/.test(ty)) type = 'out';
  if (amount < 0) { amount = -amount; type = 'out'; }
  if (amount > 0 && type === 'none') type = 'out'; if (!amount) type = 'none';
  const pr = String(pick(o, 'priority', 'prio', 'الأولوية') ?? '').toLowerCase();
  const prio = /high|عال|^h$|urgent|^3$/.test(pr) ? 'h' : /low|منخفض|^l$|^1$/.test(pr) ? 'l' : 'm';
  let subsRaw = pick(o, 'subs', 'subtasks', 'المهام الفرعية') || [];
  if (typeof subsRaw === 'string') subsRaw = subsRaw.split(/\s*\|\s*|[,،]/).map(s => s.trim()).filter(Boolean);
  const subs = subsRaw.map(s => {
    if (typeof s === 'string') { const d = /^✓/.test(s); return {t:s.replace(/^[✓○]\s*/, ''), d}; }
    return {t:String(pick(s, 't', 'title', 'text', 'name') ?? ''), d:truthy(pick(s, 'd', 'done', 'completed')), time:normTime(pick(s, 'time')), doneAt:normTime(pick(s, 'doneAt'))};
  }).filter(s => s.t);
  const st = pick(o, 'done', 'completed', 'isDone', 'مكتملة', 'الحالة');
  const rep = String(pick(o, 'repeat', 'التكرار') ?? 'none'); 
  return {id:uid(), title:String(title).trim(), catName:String(pick(o, 'category', 'cat', 'الفئة') ?? ''), date:normDate(pick(o, 'date', 'dueDate', 'due', 'التاريخ')), done:truthy(st), doneDay:pick(o,'doneDay')?normDate(pick(o,'doneDay')):null, prio, est:parseInt(pick(o, 'est', 'estimatedTime', 'estimated') || 0) || 0, amount, type, subs, repeat:'none', time:normTime(pick(o, 'time', 'الوقت')), remind:(pick(o, 'remind') != null) ? Number(pick(o, 'remind')) : null, doneAt:normTime(pick(o, 'doneAt')), reminded:false, notes:String(pick(o, 'notes', 'note', 'ملاحظات') ?? ''), created:Number(pick(o, 'created', 'createdAt')) || Date.now()};
}
function parseCSV(text) {
  text = text.replace(/^\uFEFF/, ''); const first = text.split(/\r?\n/)[0] || '', delim = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === delim) { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x.trim() !== '')) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if (row.some(x => x.trim() !== '')) rows.push(row);
  if (rows.length < 2) return [];
  const head = rows[0].map(h => h.trim());
  return rows.slice(1).map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
async function readImport(file) {
  const name = file.name.toLowerCase(); let tasks = [], cats = null, txs = [], mzIn = null;
  if (/\.(xlsx|xls)$/.test(name)) {
    try {
      if (!window.XLSX) await loadScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
      const wb = XLSX.read(await file.arrayBuffer(), {type:'array', cellDates:true}); const ws = wb.Sheets[wb.SheetNames[0]];
      tasks = XLSX.utils.sheet_to_json(ws, {raw:true, defval:''}).map(normTask);
    } catch (e) { toast('الاستيراد من Excel محتاج إنترنت أول مرة — احفظ الملف CSV وجرّب'); return null; }
  } else {
    const text = await file.text();
    if (/\.json$/.test(name) || /^\s*[\[{]/.test(text)) {
      let j; try { j = JSON.parse(text); } catch (e) { return null; }
      const arr = Array.isArray(j) ? j : (j.tasks || j.data || j.items || []);
      tasks = arr.map(normTask); if (j.cats && Array.isArray(j.cats)) cats = j.cats; if (Array.isArray(j.tx)) txs = j.tx; if (j.mz && typeof j.mz === 'object') mzIn = j.mz; if (Array.isArray(j.templates)) importTpl = j.templates;
      if (j.focusLog) importFocus = j.focusLog; if (j.vault && typeof j.vault === 'object' && !Array.isArray(j.vault)) importVault = j.vault;
    } else if (/\.csv$/.test(name) || /[,;\t].*\n/.test(text.slice(0, 400))) tasks = parseCSV(text).map(normTask);
    else tasks = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => normTask({title:l}));
  }
  tasks = tasks.filter(Boolean); const vlt = importVault; importVault = null; return (tasks.length || txs.length || mzIn || vlt) ? {tasks, cats, tx:txs, mz:mzIn, vault:vlt} : null;
}
let importFocus = null, pendingImport = null, importTpl = null, importVault = null;
const dupKey = x => (x.title + '|' + x.date).toLowerCase().trim();
function mergeImport(src) {
  const keys = new Set(S.tasks.map(dupKey)); let added = 0, skipped = 0;
  if (src.cats) src.cats.forEach(c => { if (c && c.id && c.name && !cat(c.id)) S.cats.push({id:c.id, name:c.name, color:c.color || '#64748b'}); });
  (src.tasks || []).forEach(x => {
    const k = dupKey(x); if (keys.has(k)) { skipped++; return; } keys.add(k);
    if (x.catName !== undefined) {
      let nm = x.catName.trim(); if (nm === 'شغل') nm = 'عمل'; let c = cat(nm) || S.cats.find(c => c.name === nm || t(c.name) === nm);
      if (!c && nm) { c = {id:'c_' + uid(), name:nm, color:'#' + ((Math.random() * 0xbbbbbb + 0x333333) | 0).toString(16).padStart(6, '0')}; S.cats.push(c); }
      x.cat = c ? c.id : S.cats[0].id; delete x.catName;
    }
    if (x.done) x.doneDay = x.doneDay || x.date; if (!x.subs) x.subs = []; if (!x.cat || !cat(x.cat)) x.cat = S.cats[0].id;
    S.tasks.push(x); added++;
  });
  if (importFocus) { Object.entries(importFocus).forEach(([d, s]) => { S.focusLog[d] = Math.max(S.focusLog[d] || 0, s); }); importFocus = null; }
  if (!S.tx) S.tx = [];
  const tk = new Set(S.tx.map(x => [x.title, x.date, x.amount, x.type].join('|')));
  (src.tx || []).forEach(x => {
    if (!x || !(+x.amount > 0)) return;
    const k = [x.title, x.date, +x.amount, x.type].join('|'); if (tk.has(k)) { skipped++; return; } tk.add(k);
    S.tx.push({id:uid(), title:String(x.title || ''), cat:x.cat && cat(x.cat) ? x.cat : S.cats[0].id, date:normDate(x.date), time:normTime(x.time), type:x.type === 'in' ? 'in' : 'out', amount:+x.amount, notes:String(x.notes || ''), created:x.created || Date.now()}); added++;
  });
  if (!S.templates) S.templates = [];
  [...(src.templates || []), ...(importTpl || [])].forEach(q => { if (q && q.name && Array.isArray(q.subs) && !S.templates.some(y => y.name === q.name)) S.templates.push({id:'t_' + uid(), name:String(q.name), subs:q.subs.map(String)}); });
  importTpl = null;
  added += mzMerge(src.mz);
  if (src.vault) { S.settings.vault = {...(S.settings.vault || {}), ...src.vault}; if (!S.vault) S.vault = {recs:[]}; added++; }
  if (src.az) { Object.keys(src.az.n || {}).forEach(k => { if (!(k in S.az.n)) S.az.n[k] = src.az.n[k]; }); (src.az.c || []).forEach(c => { if (c && c.id && !S.az.c.some(y => y.id === c.id)) S.az.c.push(c); }); }
  migrateCats(S); save(); return {added, skipped};
}
function importPreview(p) {
  pendingImport = p; const keys = new Set(S.tasks.map(dupKey)), dups = p.tasks.filter(x => keys.has(dupKey(x))).length;
  const money = p.tasks.filter(x => x.amount > 0).length + (p.tx || []).length;
  openModal(t('استيراد'), `<p>${t('وجدنا')} <b>${p.tasks.length}</b> ${t('مهام')} ${t('و')} <b>${money}</b> ${t('معاملة مالية')}${p.mz && p.mz.sections ? ' — ' + p.mz.sections.length + ' ' + t('قسم في تألق') : ''}${dups ? ` — ${dups} ${t('مكرر هيتخطى')}` : ''}</p><div class="lbl">${t('أول 5 مهام')}</div>${p.tasks.slice(0, 5).map(x => `<div class="hl"><span>${esc(x.title)}</span><small class="mut">${x.date}</small></div>`).join('')}<div class="row"><button class="btn" data-a="doImport">${t('استيراد الكل')}</button><button class="btn sec" data-a="closeModal">${t('إلغاء')}</button></div>`);
}

/* ============ الأجندة ============ */
function agendaItems() {
  const q = ui.q.toLowerCase(), items = [];
  S.tasks.filter(x => x.date === ui.date && (ui.cat === 'all' || x.cat === ui.cat)).forEach(x => {
    if (q && ![x.title, x.notes, catName(x.cat), ...x.subs.map(s => s.t)].join(' ').toLowerCase().includes(q)) return;
    items.push({kind:'task', time:x.time || '', x});
    x.subs.forEach((s, i) => { if (s.time) items.push({kind:'sub', time:s.time, x, s, i}); });
  });
  return items;
}
function agRow(it) {
  const x = it.x, sub = it.kind === 'sub', done = sub ? it.s.d : x.done, nowT = nowHM();
  const late = !done && (x.date < today() || (x.date === today() && it.time && it.time < nowT));
  const amt = !sub && x.amount > 0 && x.type !== 'none' ? `<span class="${x.type === 'in' ? 'in' : 'out'}">${x.type === 'in' ? '+' : '-'}${mh(x.amount)}</span>` : '';
  const sd = x.subs.filter(s => s.d).length;
  return `<div class="ag"><span class="atm ${late ? 'late' : ''}">${it.time ? fmtTime(it.time) : '—'}</span><button class="cb sm ${done ? 'on' : ''}" data-a="${sub ? 'subToggle' : 'toggle'}" data-id="${x.id}" data-i="${sub ? it.i : ''}">✓</button>
  <div class="tmain"><div class="ttl ${done ? 'dn' : ''}"><span class="pd p-${x.prio}"></span><span class="tt">${esc(sub ? it.s.t : x.title)}</span></div>
  <div class="meta">${sub ? `<span>↳ ${esc(x.title)}</span>` : `<span><i class="dot" style="background:${catColor(x.cat)}"></i> ${esc(catName(x.cat))}</span>${x.subs.length ? `<span>☑ ${sd}/${x.subs.length}</span>` : ''}${amt}${x.remind != null && x.remind !== '' && x.time ? '<span>🔔</span>' : ''}`}${done && (sub ? it.s.doneAt : x.doneAt) ? `<span>✓ ${fmtTime(sub ? it.s.doneAt : x.doneAt)}</span>` : ''}</div></div>
  <button class="eb" data-a="edit" data-id="${x.id}">✏️</button></div>`;
}
function agendaHTML() {
  const items = agendaItems();
  if (!items.length) return `<div class="empty">📭<br>${t('مفيش مهام هنا')}</div>`;
  const timed = items.filter(i => i.time).sort((a, b) => a.time.localeCompare(b.time) || prioRank[a.x.prio] - prioRank[b.x.prio]);
  const rest = sortTasks(items.filter(i => !i.time).map(i => i.x)).map(x => ({kind:'task', time:'', x}));
  const isToday = ui.date === today(), nowT = nowHM(); let h = '', lastHr = null, nowDone = !isToday;
  const nowLine = () => `<div class="anow">${t('الآن')} · ${fmtTime(nowT)}</div>`;
  timed.forEach(it => {
    if (!nowDone && it.time > nowT) { h += nowLine(); nowDone = true; lastHr = null; }
    const hr = it.time.slice(0, 2);
    if (hr !== lastHr) { h += `<div class="ahr">${fmtTime(hr + ':00')}</div>`; lastHr = hr; }
    h += agRow(it);
  });
  if (!nowDone) h += nowLine();
  if (rest.length) h += `<div class="ahr">${t('بدون وقت')}</div>` + rest.map(agRow).join('');
  return h;
}

/* ============ القوالب ============ */
const tplOptions = () => `<option value="">📋 ${t('قالب جاهز')}</option>` + (S.templates || []).map(q => `<option value="${q.id}">${esc(q.name)}</option>`).join('');
function fillTplSelect() { const s = $('#ntp'); if (s) { s.innerHTML = tplOptions(); s.value = ''; } }
function applyTpl(id) {
  const q = (S.templates || []).find(y => y.id === id); if (!q) return;
  $('#ns').value = q.subs.join('، ');
  if (!$('#nt').value.trim()) { $('#nt').value = q.name + ' '; }
  const n = $('#nt'); n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch (e) {}
}
function tplModal(id, pre) {
  const x = id ? S.templates.find(q => q.id === id) : null, v = x || pre || {name:'', subs:[]};
  openModal(id ? t('تعديل القالب') : t('قالب جديد'), `<div class="lbl">${t('اسم القالب')}</div><input id="tn" value="${esc(v.name)}">
  <div class="lbl">${t('المهام الفرعية')} — ${t('كل مهمة في سطر، والوقت اختياري في آخر السطر مثال')}: <bdi dir="ltr">14:30</bdi></div><textarea id="tl" rows="6">${esc(v.subs.join('\n'))}</textarea>
  <div class="row"><button class="btn" data-a="tplDo" data-id="${id || ''}">${t('حفظ')}</button><button class="btn sec" data-a="closeModal">${t('إلغاء')}</button></div>`);
  setTimeout(() => $('#tn') && $('#tn').focus(), 60);
}
function tplDo(id) {
  const name = $('#tn').value.trim(), subs = $('#tl').value.split('\n').map(l => l.replace(/[,،]/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (!name) { $('#tn').focus(); return toast('اكتب اسم القالب'); }
  if (!subs.length) { $('#tl').focus(); return toast('اكتب مهمة فرعية واحدة على الأقل'); }
  if (!S.templates) S.templates = [];
  if (id) { const x = S.templates.find(q => q.id === id); x.name = name; x.subs = subs; } else S.templates.push({id:'t_' + uid(), name, subs});
  save(); closeModal(); const k = ui.addKeep; ui.addKeep = null; if (ui.page === 'settings') settingsPage(); else if (k) openAdd(k); toast('تم حفظ القالب');
}
function tplFromForm() {
  const subs = parseSubs($('#ns').value).map(s => s.t + (s.time ? ' ' + s.time : ''));
  if (!subs.length) { $('#ns').focus(); return toast('اكتب المهام الفرعية الأول عشان تحفظها كقالب'); }
  ui.addKeep = addSnap(); tplModal(null, {name:$('#nt').value.trim(), subs});
}

/* ============ تألق ============ */
const MZ_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MZ_TIERS = [[0, 'بداية موفقة', 'أول الغيث قطرة، والنية بداية النور'], [25, 'خطوات طيبة', 'أحبّ الأعمال أدومها وإن قلّ'], [50, 'عزيمة صادقة', 'واصل، فأنت في منتصف الطريق'], [75, 'ما شاء الله، قرّبت', 'لمسة أخيرة ويكتمل يومك'], [100, 'يوم مكتمل', 'تم بحمد الله — حافظ على هذا الصدق']];
const normMz = m => {
  const b = defaultMizan();
  if (!m || typeof m !== 'object') return b;
  return {sections:Array.isArray(m.sections) ? m.sections : b.sections, days:(m.days && typeof m.days === 'object') ? m.days : {}, fired:m.fired || {}, snz:m.snz || {}};
};
function mzGet(date, create) {
  let r = S.mz.days[date];
  if (!r && create) r = S.mz.days[date] = {};
  if (r) { r.v = r.v || {}; r.modes = r.modes || {}; r.off = r.off || {}; r.skip = r.skip || {}; r.nums = r.nums || {}; }
  return r || {v:{}, modes:{}, off:{}, skip:{}, nums:{}};
}
const mzMode = (sec, rec) => sec.modes && sec.modes.length ? (rec.modes[sec.id] || sec.modes[0].id) : null;
function mzCounted(sec, it, date, rec) {
  if (sec.optional && rec.off[sec.id]) return false;
  const mode = mzMode(sec, rec);
  if (mode === 'off') return false;
  if (it.days && it.days.length && !it.days.includes(pd(date).getDay())) return false;
  if (it.modes && it.modes.length && mode && !it.modes.includes(mode)) return false;
  if (it.skip && rec.skip[it.id]) return false;
  return true;
}
const mzMax = it => it.type === 'choice' ? Math.max(0, ...(it.opts || []).map(o => +o.p || 0)) : (+it.pts || 0);
const mzEarn = (it, rec) => { const v = rec.v[it.id]; if (it.type === 'choice') { const o = (it.opts || [])[v]; return o ? (+o.p || 0) : 0; } return v === 1 ? (+it.pts || 0) : 0; };
function mzStats(date) {
  const rec = mzGet(date), secs = []; let earned = 0, avail = 0;
  S.mz.sections.forEach(sec => {
    let e = 0, a = 0;
    const items = sec.items.map(it => { const c = mzCounted(sec, it, date, rec), mx = c ? mzMax(it) : 0, ea = c ? mzEarn(it, rec) : 0; e += ea; a += mx; return {it, c, mx, ea}; });
    earned += e; avail += a; secs.push({sec, items, e, a});
  });
  return {earned, avail, pct:avail ? Math.round(earned / avail * 100) : 0, secs, rec};
}
function mzFind(id) { for (const sec of S.mz.sections) { const it = sec.items.find(x => x.id === id); if (it) return {sec, it}; } return null; }
function mzMerge(src) {
  if (!src || typeof src !== 'object') return 0;
  if (!S.mz) S.mz = defaultMizan();
  let n = 0;
  (src.sections || []).forEach(sec => { if (sec && sec.id && sec.name && Array.isArray(sec.items) && !S.mz.sections.some(x => x.id === sec.id)) { S.mz.sections.push(sec); n++; } });
  Object.entries(src.days || {}).forEach(([d, r]) => { if (r && typeof r === 'object' && !S.mz.days[d]) S.mz.days[d] = r; });
  return n;
}

/* ---- الصفحة ---- */
function mizanPage() {
  if (!ui.mzDate) ui.mzDate = today();
  $('#page').innerHTML = `<div class="card datebar" id="mzbar" style="position:relative"></div><div class="seg" id="mztabs" style="margin-bottom:12px;background:var(--card)"></div><button class="btn sec" data-a="azOpen" data-id="free" style="margin-bottom:12px">📿 ${t('السبحة والأذكار المطلقة')}</button><div id="mzbody"></div>`;
  renderMizan();
}
function renderMizan() {
  if (!$('#mzbody')) return;
  const d = ui.mzDate, en = LANG === 'en', an = ui.mzTab === 'an';
  $('#mzbar').innerHTML = `<button class="ib" data-a="mzPrev">${en ? '←' : '→'}</button><div class="dtxt" ${an ? '' : 'data-a="mzToday" title="' + t('اليوم') + '"'}>${an ? (ui.mzRange === 'week' ? fmtShort(addDays(d, -6)) + ' – ' + fmtShort(d) : fmtMonth(d)) : fmtDate(d)}</div><button class="ib" data-a="mzNext">${en ? '→' : '←'}</button>
    <button class="ib" data-a="mzPick">📅</button><input type="date" id="mzdp" value="${d}" style="position:absolute;opacity:0;pointer-events:none;width:1px;height:1px">`;
  $('#mztabs').innerHTML = [['day', '✅ ' + t('تقييم اليوم')], ['an', '📈 ' + t('التحليل')]].map(([k, n]) => `<button data-a="mzTab" data-id="${k}" class="${ui.mzTab === k ? 'on' : ''}">${n}</button>`).join('');
  $('#mzbody').innerHTML = an ? mzAnalysisHTML() : mzDayHTML();
}
function mzDayHTML() {
  const st = mzStats(ui.mzDate), tier = MZ_TIERS.filter(x => st.pct >= x[0] && (x[0] < 100 || st.pct === 100)).pop(), C = 2 * Math.PI * 50;
  let h = `<div class="card"><div class="mzsum"><div class="mzring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" fill="none" stroke="var(--bd)" stroke-width="10"/><circle cx="60" cy="60" r="50" fill="none" stroke="var(--pri)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(C * st.pct / 100).toFixed(1)} ${C.toFixed(1)}"/></svg><div class="mzpct">${st.pct}<small>%</small></div></div>
    <div class="mzinfo"><div class="mzpts"><b>${st.earned}</b> / ${st.avail} ${t('نقطة')}</div>${st.avail ? `<div class="mztier">${t(tier[1])}</div><div class="mzq">${t(tier[2])}</div>` : `<div class="mzq">${t('مفيش بنود محسوبة في اليوم ده')}</div>`}</div></div>
    <div class="row"><button class="btn sec" data-a="mzCopy">📋 ${t('نسخ نتيجتي')}</button><button class="btn sec" data-a="mzReset">↻ ${t('ابدأ من جديد')}</button></div></div>`;
  h += `<div class="cats">${st.secs.map(x => `<button class="cat" data-a="mzJump" data-id="${x.sec.id}">${esc(x.sec.name)}</button>`).join('')}</div>`;
  h += st.secs.map(x => mzSecHTML(x, st)).join('');
  h += `<button class="btn sec" data-a="mzSecNew" style="margin-bottom:12px">+ ${t('قسم جديد')}</button>
    <div class="card" style="text-align:center;color:var(--mut)"><b style="color:var(--pri)">${t('الفريضة فقط هي الإلزامية يوميًا، والباقي على قدر طاقتك.')}</b><br><small>${t('اليوم لا يحتاج الكمال؛ يحتاج صدقًا واحدًا تلو الآخر.')}</small></div>`;
  return h;
}
function mzSecHTML(x, st) {
  const {sec, items, e, a} = x, rec = st.rec, mode = mzMode(sec, rec), mObj = sec.modes && sec.modes.find(m => m.id === mode);
  let h = `<div class="card" id="mzs_${sec.id}"><div class="mzh" data-a="mzFold" data-id="${sec.id}"><span class="mzic">${esc(sec.icon || '⭐')}</span><div class="mzt2"><b>${esc(sec.name)}</b><small>${esc(sec.sub || '')}</small></div><div class="mzpt"><b>${e}</b> / ${a}<br>${t('نقطة')}</div><button class="mzgear" data-a="mzSecEdit" data-id="${sec.id}" aria-label="edit">⚙️</button></div><div class="bar" style="margin-top:10px"><i style="width:${a ? e / a * 100 : 0}%"></i></div>`;
  if (ui.mzFold[sec.id]) return h + '</div>';
  if (sec.optional) h += `<div class="mzrow" style="margin-top:10px"><button class="cb sm ${rec.off[sec.id] ? '' : 'on'}" data-a="mzOff" data-id="${sec.id}">✓</button><span style="font-weight:600">${t('مفعّل اليوم')}</span><span class="mzbadge" style="margin-inline-start:auto">${t('قسم إضافي • ليس يوميًا')}</span></div>`;
  if (sec.modes && sec.modes.length) h += `<div class="lbl">${esc(sec.modeLabel || t('نوع اليوم'))}</div><div class="seg">${sec.modes.map(m => `<button data-a="mzMode" data-id="${sec.id}" data-m="${m.id}" class="${m.id === mode ? 'on' : ''}">${esc(m.name)}</button>`).join('')}</div>${mObj && mObj.hint ? `<p class="mzhint">${esc(mObj.hint)}</p>` : ''}`;
  if (sec.num) h += `<div class="lbl">${esc(sec.numLabel || t('رقم الدرس'))}</div><input inputmode="numeric" data-change="mzNum" data-id="${sec.id}" value="${esc(rec.nums[sec.id] || '')}" placeholder="${esc(sec.numHint || '')}">`;
  if (sec.banner) h += `<div class="mzban">${esc(sec.banner)}</div>`;
  if (items.some(o => o.it.type === 'check' && azLink(o.it))) h += `<div class="azinfo">📿 ${t('اضغط أيقونة السبحة بجانب الذكر لفتح الأذكار بنصها ومصدرها وعدّاد إلكتروني؛ وعند الانتهاء تُوضع علامة ✓ (صح) على الذكر تلقائيًا.')}</div>`;
  h += items.map(o => mzItemHTML(o, rec)).join('');
  return h + `<button class="mzadd" data-a="mzItemNew" data-id="${sec.id}">+ ${t('أضف إنجازًا جديدًا')}</button></div>`;
}
function mzItemHTML(o, rec) {
  const it = o.it, notes = [];
  if (it.days && it.days.length) notes.push(it.days.map(d => MZ_DAYS[d]).join(' و') + ' ' + t('فقط') + ' • ' + (o.c ? t('محسوب اليوم') : t('غير محسوب اليوم')));
  else if (!o.c) notes.push(t('غير محسوب اليوم'));
  const lk = it.type === 'check' ? azLink(it) : '';
  if (lk && AZKAR.sets[lk]) { const pg = azProg(ui.mzDate, lk); notes.push('📿 ' + pg.done + '/' + pg.total); }
  if (it.tag) notes.push(it.tag);
  if (it.rt) notes.push('🔔 ' + fmtTime(it.rt));
  const sub = notes.length ? `<div class="mzsub">${notes.map(esc).join(' • ')}</div>` : '';
  const edit = (lk ? `<button class="mzedit" data-a="azOpen" data-id="${lk}" title="${t('افتح الأذكار')}">📿</button>` : '') + `<button class="mzedit" data-a="mzItemEdit" data-id="${it.id}">✏️</button>`;
  const sk = it.skip ? `<div class="mzsk"><span>${t('يُحسب اليوم؟')}</span><div class="seg"><button data-a="mzSkip" data-id="${it.id}" data-v="yes" class="${rec.skip[it.id] ? '' : 'on'}">${t('نعم')}</button><button data-a="mzSkip" data-id="${it.id}" data-v="no" class="${rec.skip[it.id] ? 'on' : ''}">${t('لا')}</button></div></div>` : '';
  if (it.type === 'choice') {
    const sel = rec.v[it.id] != null ? rec.v[it.id] : (it.opts || []).findIndex(op => +op.p === 0);
    return `<div class="mzit ${o.c ? '' : 'mzoff'}"><div class="mzrow"><div class="tmain"><b>${esc(it.name)}</b>${sub}</div>${edit}</div><div class="mzopts">${(it.opts || []).map((op, i) => `<button class="mzopt ${sel === i ? 'on' : ''}" data-a="mzOpt" data-id="${it.id}" data-i="${i}"><i class="rd"></i><span>${esc(op.n)}</span><b>${+op.p}</b></button>`).join('')}</div>${sk}</div>`;
  }
  return `<div class="mzit ${o.c ? '' : 'mzoff'}"><div class="mzrow"><button class="cb ${rec.v[it.id] === 1 ? 'on' : ''}" data-a="mzCheck" data-id="${it.id}">✓</button><div class="tmain"><div class="ttl">${esc(it.name)}</div>${sub}</div><span class="mzbadge">+${+it.pts || 0}</span>${edit}</div>${sk}</div>`;
}
async function mzCopy() {
  const st = mzStats(ui.mzDate);
  const txt = [`مسابقة اليوم | تقييم ${fmtDate(ui.mzDate)}`, `🏆 ${st.earned} / ${st.avail} نقطة — ${st.pct}%`, ...st.secs.filter(x => x.a > 0).map(x => `${x.sec.icon || '•'} ${x.sec.name}: ${x.e}/${x.a}`), '', t('برنامج منجز بواسطة شريف رمضان')].join('\n');
  try { await navigator.clipboard.writeText(txt); toast('تم نسخ النتيجة'); }
  catch (e) { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('تم نسخ النتيجة'); } catch (e2) { toast('تعذّر النسخ'); } ta.remove(); }
}

/* ---- التحليل ---- */
function mzDates() {
  if (ui.mzRange === 'week') return Array.from({length:7}, (_, i) => addDays(ui.mzDate, i - 6));
  const [a, b] = mb(ui.mzDate), out = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out;
}
function mzStreak() {
  const ok = x => S.mz.days[x] && mzStats(x).pct >= 50; let d = today(), n = 0;
  if (!ok(d)) d = addDays(d, -1);
  while (ok(d) && n < 800) { n++; d = addDays(d, -1); }
  return n;
}
const mzHeat = p => `background:color-mix(in srgb,#0f766e ${Math.max(14, p)}%,var(--bg));${p >= 55 ? 'color:#fff' : ''}`;
function mzAnalysisHTML() {
  const dates = mzDates(), ev = dates.filter(d => S.mz.days[d]), per = ev.map(d => ({d, st:mzStats(d)}));
  let te = 0, ta = 0; const itemAgg = {}, secAgg = {};
  per.forEach(({st}) => { te += st.earned; ta += st.avail; st.secs.forEach(sx => {
    if (sx.a > 0) { const g = secAgg[sx.sec.id] = secAgg[sx.sec.id] || {name:sx.sec.name, icon:sx.sec.icon, e:0, a:0}; g.e += sx.e; g.a += sx.a; }
    sx.items.forEach(o => { if (o.c && o.mx > 0) { const g = itemAgg[o.it.id] = itemAgg[o.it.id] || {name:o.it.name, sec:sx.sec.name, e:0, m:0, n:0}; g.e += o.ea; g.m += o.mx; g.n++; } });
  }); });
  const avg = ta ? Math.round(te / ta * 100) : 0, best = per.reduce((b, x) => (!b || x.st.pct > b.st.pct) ? x : b, null), pctOf = {}; per.forEach(x => pctOf[x.d] = x.st.pct);
  let h = `<div class="mon"><div>${t('متوسط النسبة')}<b>${avg}%</b></div><div>${t('أيام متقيّمة')}<b>${ev.length} / ${dates.length}</b></div><div>${t('سلسلة الالتزام')}<b>🔥 ${mzStreak()}</b></div></div>
  <div class="seg" style="margin:10px 0">${[['week', 'آخر ٧ أيام'], ['month', 'الشهر']].map(([k, n]) => `<button data-a="mzRange" data-id="${k}" class="${ui.mzRange === k ? 'on' : ''}">${t(n)}</button>`).join('')}</div>`;
  let grid;
  if (ui.mzRange === 'week') grid = `<div class="mzcal">${dates.map(d => `<button class="mzcell" data-a="mzGoDay" data-id="${d}" style="${pctOf[d] != null ? mzHeat(pctOf[d]) : ''}"><span>${new Intl.DateTimeFormat(loc(), {weekday:'short'}).format(pd(d))}</span><small>${pctOf[d] != null ? pctOf[d] + '%' : '—'}</small></button>`).join('')}</div>`;
  else {
    const [y, mo] = ui.mzDate.slice(0, 7).split('-').map(Number), first = (new Date(y, mo - 1, 1).getDay() + 1) % 7;
    const wk = Array.from({length:7}, (_, i) => new Intl.DateTimeFormat(loc(), {weekday:'narrow'}).format(new Date(2024, 0, 6 + i)));
    grid = `<div class="mzcal">${wk.map(w => `<div class="h" style="font-size:12px;color:var(--mut);font-weight:700">${w}</div>`).join('')}${'<div></div>'.repeat(first)}${dates.map(d => `<button class="mzcell" data-a="mzGoDay" data-id="${d}" style="${pctOf[d] != null ? mzHeat(pctOf[d]) : ''}"><span>${+d.slice(8)}</span>${pctOf[d] != null ? `<small>${pctOf[d]}%</small>` : ''}</button>`).join('')}</div>`;
  }
  h += `<div class="card">${grid}<p class="mzhint">${t('الأيام الرمادية لسه ما اتقيّمتش.')}</p></div>`;
  if (!ev.length) return h + `<div class="empty">📈<br>${t('مفيش أيام متقيّمة في الفترة دي')}</div>`;
  const bar = (name, sub, r) => `<div class="mzbarrow"><div class="prow"><span>${esc(name)} ${sub ? `<small class="mut">${esc(sub)}</small>` : ''}</span><span>${Math.round(r * 100)}%</span></div><div class="bar" style="height:6px"><i style="width:${r * 100}%"></i></div></div>`;
  h += `<div class="card"><div class="sect">${t('الأقسام')}</div>${Object.values(secAgg).map(g => bar((g.icon || '') + ' ' + g.name, '', g.a ? g.e / g.a : 0)).join('')}</div>`;
  const rows = Object.values(itemAgg).map(g => ({...g, r:g.e / g.m})).filter(g => g.n >= Math.min(2, ev.length));
  const strong = rows.slice().sort((a, b) => b.r - a.r || b.n - a.n).slice(0, 5), weak = rows.filter(g => g.r < 1).sort((a, b) => a.r - b.r || b.n - a.n).slice(0, 5);
  if (strong.length) h += `<div class="card"><div class="sect">💪 ${t('نقاط قوتك')}</div>${strong.map(g => bar(g.name, g.sec, g.r)).join('')}</div>`;
  if (weak.length) h += `<div class="card"><div class="sect">🎯 ${t('محتاج اهتمام')}</div>${weak.map(g => bar(g.name, g.sec, g.r)).join('')}</div>`;
  if (best) h += `<div class="card" style="text-align:center">🏅 ${t('أفضل يوم')}: <b>${fmtDate(best.d)}</b> — ${best.st.pct}%</div>`;
  return h;
}

/* ---- التعديل ---- */
function mzItemModal(secId, itemId) {
  const sec = S.mz.sections.find(s => s.id === secId), it = itemId ? sec.items.find(x => x.id === itemId) : null;
  const v = it || {name:'', type:'check', pts:2, opts:[], days:[], modes:[], skip:false, tag:'', rt:''};
  ui.mzType = v.type;
  const modeChips = sec.modes ? sec.modes.filter(m => m.id !== 'off') : [];
  openModal(itemId ? t('تعديل إنجاز') : t('إنجاز جديد'), `
  <div class="lbl">${t('اسم الإنجاز')}</div><input id="mn" value="${esc(v.name)}">
  <div class="lbl">${t('النوع')}</div><div class="seg" id="mtseg"><button data-a="mzType" data-id="check" class="${v.type === 'check' ? 'on' : ''}">${t('علامة بنقاط')}</button><button data-a="mzType" data-id="choice" class="${v.type === 'choice' ? 'on' : ''}">${t('اختيار بدرجات')}</button></div>
  <div id="mpts" ${v.type === 'check' ? '' : 'hidden'}><div class="lbl">${t('النقاط')}</div><input id="mp" inputmode="numeric" value="${+v.pts || 2}"></div>
  <div id="mopt" ${v.type === 'choice' ? '' : 'hidden'}><div class="lbl">${t('الخيارات: كل خيار في سطر بالشكل')} <bdi dir="ltr">النص = النقاط</bdi></div><textarea id="mo" rows="4">${esc((v.opts || []).map(o => o.n + ' = ' + o.p).join('\n'))}</textarea></div>
  <div class="lbl">${t('أيام الظهور (سيبها فاضية = كل يوم)')}</div><div class="mzdays" id="mdays">${MZ_DAYS.map((n, i) => `<button class="chipb ${(v.days || []).includes(i) ? 'on' : ''}" data-a="chipTog" data-id="${i}">${n}</button>`).join('')}</div>
  ${modeChips.length ? `<div class="lbl">${t('يُحسب في أنواع الأيام')}</div><div class="mzdays" id="mmodes">${modeChips.map(m => `<button class="chipb ${(!v.modes || !v.modes.length || v.modes.includes(m.id)) ? 'on' : ''}" data-a="chipTog" data-id="${m.id}">${esc(m.name)}</button>`).join('')}</div>` : ''}
  <div class="lbl">${t('مفتاح «يُحسب اليوم؟»')}</div><div class="mzdays"><button class="chipb ${v.skip ? 'on' : ''}" id="mskip" data-a="chipTog">${t('إظهار المفتاح بجوار البند')}</button></div>
  <div class="lbl">${t('ملاحظة صغيرة (اختياري)')}</div><input id="mtg" value="${esc(v.tag || '')}">
  <div class="lbl">🔔 ${t('تنبيه يومي (اختياري)')}</div><input type="time" id="mrt" value="${esc(v.rt || '')}">
  <div class="row"><button class="btn" data-a="mzItemSave" data-id="${itemId || ''}" data-s="${secId}">${t('حفظ')}</button>${itemId ? `<button class="btn red" data-a="mzItemDel" data-id="${itemId}" data-s="${secId}">${t('حذف')}</button>` : ''}<button class="btn sec" data-a="closeModal">${t('إلغاء')}</button></div>`);
  if (!itemId) setTimeout(() => $('#mn') && $('#mn').focus(), 60);
}
function mzItemSave(id, secId) {
  const sec = S.mz.sections.find(s => s.id === secId), name = $('#mn').value.trim(); if (!name) { $('#mn').focus(); return toast('اكتب اسم الإنجاز'); }
  const o = {name, type:ui.mzType, days:[...document.querySelectorAll('#mdays .chipb.on')].map(b => +b.dataset.id), tag:$('#mtg').value.trim(), rt:$('#mrt').value || '', skip:$('#mskip').classList.contains('on')};
  if (o.type === 'check') o.pts = Math.abs(parseFloat(latin($('#mp').value))) || 2;
  else {
    o.opts = $('#mo').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const i = l.lastIndexOf('='); return i > 0 ? {n:l.slice(0, i).trim(), p:Math.abs(parseFloat(latin(l.slice(i + 1)))) || 0} : {n:l, p:0}; });
    if (o.opts.length < 2) return toast('اكتب خيارين على الأقل');
  }
  const mc = document.querySelectorAll('#mmodes .chipb'); o.modes = mc.length ? ([...mc].every(b => b.classList.contains('on')) ? [] : [...mc].filter(b => b.classList.contains('on')).map(b => b.dataset.id)) : [];
  if (id) { const it = sec.items.find(x => x.id === id); delete it.pts; delete it.opts; Object.assign(it, o); } else sec.items.push({id:'i_' + uid(), ...o});
  save(); closeModal(); renderMizan(); toast('تم الحفظ');
}
function mzItemDel(id, secId) { if (!confirm(LANG === 'en' ? 'Delete this item?' : 'حذف الإنجاز ده؟')) return; const sec = S.mz.sections.find(s => s.id === secId); sec.items = sec.items.filter(x => x.id !== id); save(); closeModal(); renderMizan(); }
function mzSecModal(id) {
  const x = id ? S.mz.sections.find(s => s.id === id) : null, v = x || {name:'', icon:'⭐', sub:'', optional:false};
  openModal(id ? t('تعديل القسم') : t('قسم جديد'), `<div class="lbl">${t('اسم القسم')}</div><input id="sn" value="${esc(v.name)}">
  <div class="row"><div><div class="lbl">${t('أيقونة (إيموجي)')}</div><input id="si" value="${esc(v.icon || '')}" maxlength="4"></div></div>
  <div class="lbl">${t('وصف قصير')}</div><input id="sd" value="${esc(v.sub || '')}">
  <div class="lbl">${t('قسم إضافي')}</div><div class="mzdays"><button class="chipb ${v.optional ? 'on' : ''}" id="sopt" data-a="chipTog">${t('يمكن تعطيله في أي يوم (ليس يوميًا)')}</button></div>
  <div class="row"><button class="btn" data-a="mzSecSave" data-id="${id || ''}">${t('حفظ')}</button>${id ? `<button class="btn red" data-a="mzSecDel" data-id="${id}">${t('حذف')}</button>` : ''}<button class="btn sec" data-a="closeModal">${t('إلغاء')}</button></div>`);
  if (!id) setTimeout(() => $('#sn') && $('#sn').focus(), 60);
}
function mzSecSave(id) {
  const name = $('#sn').value.trim(); if (!name) { $('#sn').focus(); return toast('اكتب اسم القسم'); }
  const o = {name, icon:$('#si').value.trim() || '⭐', sub:$('#sd').value.trim(), optional:$('#sopt').classList.contains('on')};
  if (id) Object.assign(S.mz.sections.find(s => s.id === id), o); else S.mz.sections.push({id:'s_' + uid(), items:[], ...o});
  save(); closeModal(); renderMizan();
}
function mzSecDel(id) { if (!confirm(LANG === 'en' ? 'Delete this section and its items?' : 'حذف القسم وكل بنوده؟ (النتائج القديمة بتفضل محفوظة)')) return; S.mz.sections = S.mz.sections.filter(s => s.id !== id); save(); closeModal(); renderMizan(); }

/* ---- تنبيهات تألق اليومية ---- */
function mzCheckReminders() {
  if (!S || !S.mz) return;
  const td = today(), now = Date.now(), rec = mzGet(td); let ch = false;
  S.mz.fired = S.mz.fired || {}; S.mz.snz = S.mz.snz || {};
  Object.keys(S.mz.fired).forEach(d => { if (d < addDays(td, -7)) delete S.mz.fired[d]; });
  const fired = S.mz.fired[td] = S.mz.fired[td] || {};
  S.mz.sections.forEach(sec => sec.items.forEach(it => {
    if (!it.rt) return;
    let at;
    if (S.mz.snz[it.id]) at = S.mz.snz[it.id];
    else { if (fired[it.id]) return; const [hh, mm] = it.rt.split(':').map(Number), d = new Date(); d.setHours(hh, mm, 0, 0); at = d.getTime(); }
    if (at > now) return;
    ch = true; fired[it.id] = true; delete S.mz.snz[it.id];
    if (now - at > 3 * 3600 * 1000 || !mzCounted(sec, it, td, rec) || mzEarn(it, rec) > 0) return;
    sysNotify('🔔 ' + it.name, (sec.icon || '') + ' ' + sec.name, 'mz' + it.id);
    dueQ.push('mz:' + it.id); beep(); try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {}
  }));
  if (ch) save();
}

/* ============ التنبيهات ============ */
const REM_LIST = [['', 'بدون تنبيه'], ['0', 'عند الوقت'], ['5', 'قبلها بـ 5 دقائق'], ['10', 'قبلها بـ 10 دقائق'], ['30', 'قبلها بـ 30 دقيقة'], ['60', 'قبلها بساعة'], ['1440', 'قبلها بيوم']];
const remOptions = sel => REM_LIST.map(([k, n]) => `<option value="${k}" ${String(sel ?? '') === k ? 'selected' : ''}>${t(n)}</option>`).join('');
const permText = () => !('Notification' in window) ? 'غير مدعوم في المتصفح ده' : ({granted:'مفعّل ✅', denied:'محظور — فعّله من إعدادات الموقع في المتصفح', default:'غير مفعّل'})[Notification.permission];
function askNotifPerm() { try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().then(() => { const s = $('#npStat'); if (s) s.textContent = t(permText()); }); } catch (e) {} }
function sysNotify(title, body, id) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const opt = {body, icon:'icon-192.png', badge:'icon-192.png', tag:'munjez-' + id, dir:LANG === 'en' ? 'ltr' : 'rtl', lang:LANG, vibrate:[200, 100, 200]};
    const fallback = () => { try { new Notification(title, opt); } catch (e) {} };
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(r => r ? r.showNotification(title, opt) : fallback()).catch(fallback); else fallback();
  } catch (e) {}
}
const dueQ = []; let remTimer = null;
function remindAt(x) {
  if (x.snooze) return x.snooze;
  if (!x.time || x.remind == null || x.remind === '') return null;
  const [hh, mm] = x.time.split(':').map(Number), d = pd(x.date); d.setHours(hh, mm, 0, 0);
  return d.getTime() - Number(x.remind) * 60000;
}
function fireReminder(x) {
  x.reminded = true; x.snooze = null;
  sysNotify('🔔 ' + x.title, (x.time ? '⏰ ' + fmtTime(x.time) + ' — ' : '') + catName(x.cat), x.id);
  dueQ.push(x.id); beep(); try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {}
}
function checkReminders() {
  if (!S) return; const now = Date.now(); let ch = false; stamp();
  S.tasks.forEach(x => {
    if (x.done || x.reminded) return;
    const at = remindAt(x); if (at == null || at > now) return;
    ch = true; if (now - at > 24 * 3600 * 1000) { x.reminded = true; return; }
    fireReminder(x);
  });
  quietEnd();
  mzCheckReminders();
  if (ch) save();
  showDue();
}
function showDue() {
  if (!dueQ.length || document.hidden || !$('#modal').hidden) return;
  const items = dueQ.splice(0).map(id => {
    if (String(id).startsWith('mz:')) { const f = mzFind(id.slice(3)); return f ? {mz:true, it:f.it, sec:f.sec} : null; }
    const x = T(id); return x && !x.done ? {x} : null;
  }).filter(Boolean);
  if (!items.length) return;
  openModal('🔔 ' + t('تنبيه'), items.map(o => o.mz
    ? `<div class="hl" style="align-items:center"><span><b>${esc(o.it.name)}</b><br><small class="mut">${esc(o.sec.icon || '')} ${esc(o.sec.name)} · ${fmtTime(o.it.rt)}</small></span><span style="display:flex;gap:6px"><button class="btn sec inl" data-a="mzSnooze" data-id="${o.it.id}">⏳ 10 ${t('دقائق')}</button><button class="btn inl" data-a="mzRemDone" data-id="${o.it.id}">${o.it.type === 'check' ? '✓' : '↗'}</button></span></div>`
    : `<div class="hl" style="align-items:center"><span><b>${esc(o.x.title)}</b><br><small class="mut">${o.x.time ? '⏰ ' + fmtTime(o.x.time) + ' · ' : ''}${fmtShort(o.x.date)}</small></span><span style="display:flex;gap:6px"><button class="btn sec inl" data-a="remSnooze" data-id="${o.x.id}">⏳ 10 ${t('دقائق')}</button><button class="btn inl" data-a="remDone" data-id="${o.x.id}">✓</button></span></div>`).join('') + `<div class="row"><button class="btn sec" data-a="closeModal">${t('إغلاق')}</button></div>`);
}
function subTimeModal(id, i) {
  const s = T(id).subs[i];
  openModal('🕒 ' + t('وقت التنفيذ'), `<p style="margin:0 0 8px"><b>${esc(s.t)}</b></p><input type="time" id="stm" value="${esc(s.time || '')}"><div class="row"><button class="btn" data-a="subTimeSave" data-id="${id}" data-i="${i}">${t('حفظ')}</button><button class="btn sec" data-a="subTimeClear" data-id="${id}" data-i="${i}">${t('مسح الوقت')}</button></div>`);
}

/* ============ الإعدادات ============ */
function settingsPage() {
  const s = S.settings, u = session;
  $('#page').innerHTML = `
  <div class="card"><div class="sect">${t('المظهر')}</div><div class="seg">${[['light', 'نهاري'], ['dark', 'ليلي'], ['auto', 'تلقائي']].map(([k, n]) => `<button data-a="theme" data-id="${k}" class="${s.theme === k ? 'on' : ''}">${t(n)}</button>`).join('')}</div></div>
  <div class="card"><div class="sect">${t('الحساب')}</div>
    <div class="set"><span>${u.mode === 'google' ? esc(u.name) : t('ضيف')}<br><small class="mut">${esc(u.email || '')}</small></span>${u.photo ? `<img src="${esc(u.photo)}" width="44" height="44" style="border-radius:50%" referrerpolicy="no-referrer">` : ''}</div>
    ${u.mode === 'google' ? `<div class="set"><span>☁️ ${t('المزامنة')}<br><small class="mut" id="syncStat">${syncText()}</small></span><button class="btn inl" data-a="syncNow">${t('مزامنة الآن')}</button></div>` : ''}
    ${u.mode === 'google' ? `<button class="btn sec" data-a="signOut">${t('تسجيل خروج')}</button>` : `<button class="btn sec" data-a="google">${t('الدخول بجوجل')}</button>`}</div>
  <div class="card"><div class="sect">🔔 ${t('التنبيهات')}</div><div class="set"><span>${t('إشعارات الجهاز')}</span><b id="npStat">${t(permText())}</b></div><div class="row"><button class="btn sec" data-a="notifEnable">${t('تفعيل الإشعارات')}</button><button class="btn sec" data-a="notifTest">${t('تنبيه تجريبي')}</button></div><p style="font-size:13px;color:var(--mut);margin:8px 0 0">${t('هذه تنبيهات التطبيق وهو مفتوح أو في الخلفية. للتنبيه والتطبيق مقفول فعّل «إشعارات الخلفية» أدناه.')}</p></div>
  ${pushCard()}
  <div class="card"><div class="sect">📋 ${t('القوالب')}</div>${(S.templates || []).map(q => `<div class="set"><span>${esc(q.name)}<br><small class="mut">${esc(q.subs.join(' ← '))}</small></span><span style="display:flex;gap:4px"><button data-a="tplEdit" data-id="${q.id}">✏️</button><button data-a="tplDel" data-id="${q.id}">🗑️</button></span></div>`).join('') || `<div class="empty">${t('مفيش قوالب')}</div>`}<button class="btn sec" data-a="tplNew">+ ${t('قالب جديد')}</button></div>
  <div class="card"><div class="sect">📿 ${t('الأذكار')}</div><div class="set"><span>${t('احتساب بند الأذكار تلقائيًا عند إكمال الورد')}</span><button class="btn inl ${s.azAuto !== false ? '' : 'sec'}" data-a="azOpt" data-id="azAuto">${s.azAuto !== false ? t('مفعّل') : t('متوقف')}</button></div><div class="set"><span>${t('الاهتزاز عند العدّ')}</span><button class="btn inl ${s.azVib !== false ? '' : 'sec'}" data-a="azOpt" data-id="azVib">${s.azVib !== false ? t('مفعّل') : t('متوقف')}</button></div><p style="font-size:12px;color:var(--mut);margin:8px 0 0">${t('مصدر الأذكار: قاعدة Seen-Arabic (ترخيص MIT) + حصن المسلم. درجات الأحاديث منقولة من التخريج المذكور مع كل ذكر، وللتثبت راجع أهل العلم.')}</p></div>
  <div class="card"><div class="sect">${t('القفل')}</div><div class="set"><span>${s.pin ? '🔒 ' : ''}${s.pin ? t('إلغاء القفل') : t('تفعيل القفل برقم سري')}</span><button class="btn inl" data-a="pin">${s.pin ? t('إلغاء القفل') : '🔒'}</button></div></div>
  <div class="card"><div class="sect">${t('اللغة')}</div><button class="btn sec" data-a="lang">${LANG === 'en' ? 'عربي' : 'English'}</button></div>
  <div class="card"><div class="sect">${t('الميزانية')}</div>
    <div class="lbl">${t('الميزانية الشهرية')} (${t('ج.م')})</div><input id="bg" inputmode="decimal" value="${s.budget || ''}" data-change="budget">
    <div class="lbl">${t('ميزانية الفئات')}</div>${S.cats.map(c => `<div class="set"><span><i class="dot" style="background:${c.color}"></i> ${esc(catName(c.id))}</span><input style="width:130px" inputmode="decimal" value="${s.catBudgets[c.id] || ''}" data-change="catBudget" data-id="${c.id}"></div>`).join('')}
    <div class="lbl">${t('حساب الفلوس')}</div><div class="seg"><button data-a="moneyMode" data-id="all" class="${s.moneyMode === 'all' ? 'on' : ''}">${t('كل المهام')}</button><button data-a="moneyMode" data-id="done" class="${s.moneyMode === 'done' ? 'on' : ''}">${t('المكتملة فقط')}</button></div></div>
  <div class="card"><div class="sect">${t('الفئات')}</div>${S.cats.map(c => `<div class="set"><span><i class="dot" style="background:${c.color}"></i> ${esc(catName(c.id))}</span>${c.id.startsWith('c_') ? `<button data-a="delCat" data-id="${c.id}">🗑️</button>` : ''}</div>`).join('')}<button class="btn sec" data-a="addCat">+ ${t('فئة جديدة')}</button></div>
  <div class="card"><div class="sect">⏩ ${t('المهام المتأخرة')}</div><div class="set"><span>${t('نقل المهام غير المنتهية لليوم تلقائيًا')}<br><small class="mut">${t('لا تُنقل المتكررة ولا المهام ذات المبالغ')}</small></span><button class="btn inl ${s.rollover !== false ? '' : 'sec'}" data-a="rollOpt">${s.rollover !== false ? t('مفعّل') : t('متوقف')}</button></div></div>
  <div class="card"><div class="sect">${t('النسخ الاحتياطي')}</div><div class="row"><button class="btn sec" data-a="expJson">💾 ${t('تصدير JSON')}</button><button class="btn sec" data-a="expAllCsv">📊 ${t('تصدير Excel')}</button></div>
  <div class="row" style="margin-top:8px"><button class="btn sec" data-a="snapOpen">🛟 ${t('النسخ التلقائية')} (${snapList().length})</button><button class="btn sec" data-a="trOpen">🗑️ ${t('سلة المحذوفات')} (${S.trash.length})</button></div>${s.lastBackup ? `<div class="azs2" style="border:0;margin:6px 0 0;padding:0">${t('آخر تصدير')}: <bdi dir="ltr">${s.lastBackup}</bdi></div>` : ''}
    <div class="row"><button class="btn" data-a="importPick">📥 ${t('استيراد من ملف')}</button><input type="file" id="imf" accept=".json,.csv,.txt,.xlsx,.xls" hidden></div></div>
  <div class="card"><div class="sect">${t('عن التطبيق')}</div><p style="margin:0"><b>${t('منجز')}</b> - ${t('برنامج منجز بواسطة شريف رمضان')}</p><p style="color:var(--mut);margin:4px 0 10px">${t('رقم النسخة')}: ${VERSION}</p>
    <div class="row"><button class="btn sec" data-a="privacy">${t('سياسة الخصوصية')}</button><button class="btn sec" data-a="rate">⭐ ${t('قيّم التطبيق')}</button><button class="btn sec" data-a="install" id="inst2" ${deferredInstall ? '' : 'hidden'}>⬇️ ${t('تثبيت التطبيق')}</button></div></div>`;
}
function addCatModal() {
  openModal(t('فئة جديدة'), `<div class="lbl">${t('اسم الفئة')}</div><input id="cn"><div class="lbl">${t('اللون')}</div><input type="color" id="cc" value="#0ea5e9" style="padding:4px"><div class="row"><button class="btn" data-a="saveCat">${t('حفظ')}</button></div>`);
  setTimeout(() => $('#cn') && $('#cn').focus(), 50);
}
let deferredInstall = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; const b = $('#instBtn'); if (b) b.hidden = false; const c = $('#inst2'); if (c) c.hidden = false; });
addEventListener('appinstalled', () => { deferredInstall = null; const b = $('#instBtn'); if (b) b.hidden = true; });

