'use strict';
/* ============ الهيكل والتنقل ============ */
function shell() {
  applyLang();
  $('#root').innerHTML = `<header class="hdr"><div><div class="logo">${t('منجز')}</div><div class="sub">${t('برنامج منجز بواسطة شريف رمضان')}</div></div>
  <div class="hact"><span id="saved" class="saved">✓ ${t('تم الحفظ')}</span><button class="ib" id="instBtn" data-a="install" title="${t('تثبيت التطبيق')}" ${deferredInstall ? '' : 'hidden'}>⬇️</button><button class="ib" id="themeBtn" data-a="themeToggle"></button><button class="av" data-a="page" data-id="settings" id="avatar"></button></div></header>
  <main id="page"></main>
  <nav class="nav">${[['home', '🏠', 'اليوم'], ['money', '💰', 'المعاملات'], ['mizan', '🌟', 'تألق'], ['ach', '🏆', 'الإنجازات'], ['settings', '⚙️', 'الإعدادات']].map(([k, i, n]) => `<button data-a="page" data-id="${k}" data-nav="${k}"><span>${i}</span>${t(n)}</button>`).join('')}</nav>`;
  const av = $('#avatar'); av.innerHTML = session.photo ? `<img src="${esc(session.photo)}" referrerpolicy="no-referrer" alt="">` : esc((session.name || t('ضيف')).trim().charAt(0).toUpperCase());
  applyTheme(); showPage(ui.page);
}
function showPage(p) {
  ui.page = p; try { localStorage.setItem('munjez_page', p); } catch (e) {} document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === p));
  if (p === 'home') homePage(); else if (p === 'money') moneyPage(); else if (p === 'mizan') mizanPage(); else if (p === 'ach') achPage(); else settingsPage();
  scrollTo(0, 0);
}
function refreshAll() { showPage(ui.page); }
function startApp() {
  { let lp = null, sy = null; try { lp = localStorage.getItem('munjez_page'); sy = JSON.parse(sessionStorage.getItem('munjez_sy') || 'null'); } catch (e) {}
    if (['home', 'money', 'mizan', 'ach', 'settings'].includes(lp)) ui.page = lp; ui._restoreY = sy && sy.p === ui.page ? +sy.y || 0 : 0; }
  LANG = S.settings.lang || 'ar'; savePrefs(); ensureRecurring(); const mvd = rollover(); shell(); checkReminders(); if (mvd.length) setTimeout(() => rollModal(mvd), 800); pushQueue(); if (!remTimer) remTimer = setInterval(() => { checkReminders(); if (ui.agenda && ui.page === 'home' && ui.date === today() && !document.hidden) renderList(); }, 15000);
  if (ui._restoreY) { const y = ui._restoreY; ui._restoreY = 0; setTimeout(() => window.scrollTo(0, y), 80); }
  if (!window.__scrollHook) {
    window.__scrollHook = true; let tm = null;
    const upd = () => { const b = $('#totop'); if (b) b.hidden = window.scrollY < 500; try { sessionStorage.setItem('munjez_sy', JSON.stringify({p:ui.page, y:Math.round(window.scrollY)})); } catch (e) {} };
    window.addEventListener('scroll', () => { if (!tm) tm = setTimeout(() => { tm = null; upd(); }, 150); }, {passive:true});
    document.addEventListener('focusout', () => setTimeout(() => { if (ui._dirty && !typing() && $('#modal').hidden) { ui._dirty = false; softRefresh(); } }, 400));
    upd();
  }
  snapDaily(); trashPurge(); setTimeout(backupNag, 2500);
  if (!window.__syncPoll) {
    const poll = () => { if (document.hidden || !S || !session || session.mode !== 'google' || !FIREBASE_CONFIG) return; (fb.ready ? Promise.resolve() : loadFirebase()).then(() => cloudSync()).catch(() => {}); };
    window.__syncPoll = setInterval(poll, 45000); window.addEventListener('online', poll);
  }
  if (S.settings.pin) showLock();
  if (FIREBASE_CONFIG && session.mode === 'google') loadFirebase().then(() => cloudSync()).catch(() => {});
}

/* ============ الأحداث ============ */

/* ============ سلة المحذوفات + نسخ احتياطية تلقائية + تذكير ============ */
const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
function trashAdd(kind, data, title) { if (!S.trash) S.trash = []; S.trash.unshift({id:uid(), kind, data:JSON.parse(JSON.stringify(data)), title:String(title || ''), at:Date.now()}); if (S.trash.length > 200) S.trash.length = 200; }
function trashPurge() { const lim = Date.now() - 30 * 864e5, n = S.trash.length; S.trash = S.trash.filter(x => x.at >= lim); if (S.trash.length !== n) save(); }
const TR_ICON = {task:'✅', tx:'💰', vault:'🏦'};
function trashModal() {
  const L = S.trash;
  openModal('🗑️ ' + t('سلة المحذوفات') + ' (' + L.length + ')', `<p class="mut" style="margin-top:0">${t('تُحذف نهائيًا تلقائيًا بعد 30 يومًا.')}</p>` + (L.length ? L.map(x => `<div class="vtr"><div class="vti"><span class="vtic">${TR_ICON[x.kind] || '▫️'}</span><div><b>${esc(x.title || '—')}</b><small><bdi dir="ltr">${new Date(x.at).toLocaleString('en-GB', {dateStyle:'short', timeStyle:'short'})}</bdi></small></div></div><div class="vta"><button class="btn inl" data-a="trRestore" data-id="${x.id}">↩️ ${t('استرجاع')}</button><button class="btn inl" data-a="trDel" data-id="${x.id}">✕</button></div></div>`).join('') + `<button class="btn sec" data-a="trEmpty" style="margin-top:10px">${t('إفراغ السلة')}</button>` : `<p class="mut">${t('السلة فارغة.')}</p>`));
}
function trashRestore(id) {
  const x = S.trash.find(y => y.id === id); if (!x) return;
  if (x.kind === 'task') { if (!S.tasks.some(y => y.id === x.data.id)) S.tasks.push(x.data); }
  else if (x.kind === 'tx') { if (!S.tx.some(y => y.id === x.data.id)) S.tx.push(x.data); }
  else if (x.kind === 'vault') { if (!S.vault.recs.some(y => y.id === x.data.id)) S.vault.recs.unshift(x.data); }
  S.trash = S.trash.filter(y => y.id !== id); save(); trashModal(); toast('تم الاسترجاع'); if (ui.page === 'home') refreshHome(); else if (ui.page === 'money') moneyPage();
}
const snapKey = () => 'munjez_snaps_' + dataKey();
function snapList() { try { return JSON.parse(localStorage.getItem(snapKey())) || []; } catch (e) { return []; } }
function snapPut(label, force) {
  try {
    const L = snapList(), c = JSON.parse(JSON.stringify(S)); delete c._st; delete c._gone; const j = JSON.stringify(c);
    if (j.length > 900000) return; if (!force && L.some(x => x.d === label)) return;
    L.unshift({d:label, at:Date.now(), n:S.tasks.length + S.tx.length, json:j}); while (L.length > 6) L.pop();
    localStorage.setItem(snapKey(), JSON.stringify(L));
  } catch (e) { /* مساحة ممتلئة */ }
}
const snapDaily = () => snapPut(today());
function snapModal() {
  const L = snapList();
  openModal('🛟 ' + t('النسخ التلقائية'), `<p class="mut" style="margin-top:0">${t('يحفظ التطبيق نسخة يوميًا على هذا الجهاز (آخر 6). الاسترجاع يستبدل بيانات حسابك الحالية بالنسخة المختارة، ويحفظ نسخة قبل الاسترجاع.')}</p>` + (L.length ? L.map((x, i) => `<div class="vtr"><div class="vti"><span class="vtic">🛟</span><div><b><bdi dir="ltr">${esc(x.d)}</bdi></b><small>${x.n} ${t('عنصر')} • ${Math.round(x.json.length / 1024)} KB</small></div></div><div class="vta"><button class="btn inl sec" data-a="snapDone" data-id="${i}" title="${t('يعيد المهام المنتهية والمفقودة فقط، دون المساس بباقي بياناتك')}">✅ ${t('استرجاع المنتهي والمفقود')}</button><button class="btn inl" data-a="snapRestore" data-id="${i}">↩️ ${t('استرجاع')}</button></div></div>`).join('') : `<p class="mut">${t('لا توجد نسخ بعد.')}</p>`));
}
// استرجاع جزئي: المهام التي كانت منتهية في النسخة وصارت غير منتهية، والمهام المفقودة (غير الموجودة في السلة) — دون المساس بالباقي
function snapDone(i) {
  const x = snapList()[+i]; if (!x) return;
  let old; try { old = normalizeData(JSON.parse(x.json)); } catch (e) { return toast('تعذّرت قراءة النسخة'); }
  const inTrash = new Set((S.trash || []).filter(r => r.kind === 'task' && r.data).map(r => r.data.id));
  const fix = [], add = [];
  old.tasks.forEach(o => { const c = S.tasks.find(y => y.id === o.id); if (!c) { if (!inTrash.has(o.id)) add.push(o); } else if (o.done && !c.done) fix.push([c, o]); });
  if (!fix.length && !add.length) return toast('لا يوجد شيء لاسترجاعه من هذه النسخة');
  snapPut('قبل استرجاع المنتهي ' + new Date().toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'}), true);
  fix.forEach(([c, o]) => { c.done = true; c.doneDay = o.doneDay || c.doneDay || today(); c.doneAt = o.doneAt || c.doneAt || ''; });
  add.forEach(o => S.tasks.push(JSON.parse(JSON.stringify(o))));
  save(); closeModal(); shell(); toast('✅ أُعيد ' + fix.length + ' منتهية و' + add.length + ' مفقودة');
}
function snapRestore(i) {
  const x = snapList()[+i]; if (!x) return;
  if (!confirm(t('استرجاع نسخة') + ' ' + x.d + '؟ ' + t('ستستبدل البيانات الحالية.'))) return;
  snapPut('قبل الاسترجاع ' + new Date().toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'}), true);
  const old = SNAP, now = Date.now(); S = normalizeData(JSON.parse(x.json)); S.updated = now;
  const cur = flat(S); S._st = {}; S._gone = {}; for (const k in cur) S._st[k] = now; for (const k in old) if (!(k in cur)) S._gone[k] = now; SNAP = cur;
  save(); closeModal(); shell(); toast('تم الاسترجاع');
}
function backupNag() {
  const st = S.settings, td = today();
  if (!st.bkFirst) { st.bkFirst = td; save(); return; }
  const last = st.lastBackup || st.bkFirst;
  if (daysBetween(last, td) < 7 || (st.bkSnooze && st.bkSnooze > td) || !$('#modal').hidden) return;
  openModal('💾 ' + t('نسخة احتياطية'), `<p>${t('مرّ أكثر من أسبوع على آخر نسخة احتياطية. تصدير ملف JSON يحمي بياناتك من أي مشكلة.')}</p><div class="row"><button class="btn" data-a="bkNow">${t('تصدير الآن')}</button><button class="btn sec" data-a="bkLater">${t('ذكّرني بعد يومين')}</button></div>`);
}
function bkExport() { download('munjez-backup-' + today() + '.json', JSON.stringify({app:'munjez', version:VERSION, exported:new Date().toISOString(), ...S}, null, 1), 'application/json'); S.settings.lastBackup = today(); save(); }
// ===== قفل جرد الخزينة بالرقم السري =====
function vtGate(cb) {
  if (!S.settings.pin) return cb();
  openModal('🔒 ' + t('جرد الخزينة'), `<p>${t('أدخل الرقم السري')}</p><input id="vtpin" type="password" inputmode="numeric" maxlength="4" style="text-align:center;font-size:24px;letter-spacing:8px" autocomplete="off"><div class="row" style="margin-top:10px"><button class="btn" data-a="vtPinOk">${t('فتح')}</button></div>`);
  window.__vtCb = cb; setTimeout(() => { const i = $('#vtpin'); if (i) i.focus(); }, 60);
}
async function vtPinOk() { const v = ($('#vtpin') || {}).value || ''; if (await hashPin(latin(v)) === S.settings.pin) { const cb = window.__vtCb; window.__vtCb = null; closeModal(); cb && cb(); } else { toast('رقم سري خطأ'); const i = $('#vtpin'); if (i) { i.value = ''; i.focus(); } } }

/* ============ جرد الخزينة (خاص: لا يظهر إلا بعد تفعيله بملف الإعداد الخاص) ============ */
const VT_DEF = {org:'', dept:'', unit:'الخزينة', resp:'', txCat:'all', denoms:[200, 100, 50, 20, 10, 5, 1],
  sign:[{role:'أمين الخزينة', name:''}, {role:'راجع الحسابات', name:''}, {role:'يعتمد، المدير المالي', name:''}],
  items:[
    {id:'cash', icon:'💵', name:'نقود ورقية بالخزينة (نقدًا)', hint:'الرصيد الفعلي في درج الخزينة', cash:true},
    {id:'insta', icon:'📱', name:'رصيد تطبيق انستاباي (InstaPay)', hint:'الحساب البنكي / المحوّل لحظيًا'},
    {id:'wallet', icon:'👛', name:'محفظة إلكترونية', hint:'رصيد المحفظة الإلكترونية'},
    {id:'loans', icon:'🤝', name:'عهد مؤقتة مع زملاء', hint:'مبالغ مع زملاء لحين تقديم الفواتير'},
    {id:'checks', icon:'🧾', name:'شيكات تحت التحصيل / إيصالات', hint:'إيصالات مؤقتة معتمدة'}]};
const vtOn = () => !!(S && S.settings && S.settings.vault);
const vtCfg = () => ({...VT_DEF, ...(S.settings.vault || {})});
const vtNew = () => ({date:today(), time:nowHM(), sys:'', amts:{}, extra:[], notes:'', den:{}});
const vtDraft = () => S.settings.vaultDraft || (S.settings.vaultDraft = vtNew());
const vtNum = v => { const n = parseFloat(latin(v)); return isFinite(n) ? n : 0; };
const vtR = n => Math.round(n * 100) / 100;
function vtTxBal(date, catId) { let b = 0; allTx().forEach(x => { if (x.date <= date && (!catId || catId === 'all' || x.cat === catId)) b += x.type === 'in' ? x.amount : -x.amount; }); return vtR(b); }
function vtCalc(d, cfg) {
  const act = vtR(cfg.items.reduce((s, it) => s + vtNum(d.amts[it.id]), 0) + d.extra.reduce((s, e) => s + vtNum(e.amt), 0));
  const has = String(d.sys).trim() !== '', sys = vtNum(d.sys), diff = vtR(act - sys);
  const st = !has ? ['wait', 'في انتظار الرصيد', '⏳'] : diff === 0 ? ['ok', 'مطابقة تامة', '✅'] : diff < 0 ? ['lack', 'عجز', '🔻'] : ['over', 'زيادة', '🔺'];
  return {act, sys, diff, has, st};
}
const vtNo = date => { const n = (S.vault.recs.filter(r => r.date === date).length + 1); return 'JRD-' + date.replace(/-/g, '') + '-' + String(n).padStart(2, '0'); };
const vtRoot = () => { let v = $('#vtv'); if (!v) { v = document.createElement('div'); v.id = 'vtv'; v.className = 'azv'; document.body.appendChild(v); document.body.style.overflow = 'hidden'; v.addEventListener('input', vtInput); v.addEventListener('change', vtInput); v.addEventListener('click', vtClick); } return v; };
function vtClose() { const v = $('#vtv'); if (v) v.remove(); document.body.style.overflow = ''; }
function vtOpen() { if (!vtOn()) return; vtDraft(); vtRender(); }
let vtTimer = null;
function vtInput(e) {
  const el = e.target, k = el.dataset && el.dataset.vk; if (!k) return;
  const d = vtDraft(), id = el.dataset.id;
  if (k === 'amt') d.amts[id] = latin(el.value); else if (k === 'sys') d.sys = latin(el.value); else if (k === 'date') { d.date = el.value || today(); }
  else if (k === 'time') d.time = el.value; else if (k === 'notes') d.notes = el.value;
  else if (k === 'xn') d.extra[+id].name = el.value; else if (k === 'xd') d.extra[+id].note = el.value; else if (k === 'xa') d.extra[+id].amt = latin(el.value);
  clearTimeout(vtTimer); vtTimer = setTimeout(save, 400);
  if (k === 'date' && e.type === 'change') { vtRender(); return; }
  vtUpdate();
}
function vtUpdate() {
  const cfg = vtCfg(), c = vtCalc(vtDraft(), cfg), s = (id, h) => { const n = $('#' + id); if (n) n.innerHTML = h; };
  s('vtAct', mh(c.act) + ' <small>' + t('ج.م') + '</small>'); s('vtTot', mh(c.act));
  s('vtDiff', c.has ? mh(c.diff) + ' <small>' + t('ج.م') + '</small>' : '—');
  const b = $('#vtBadge'); if (b) { b.className = 'vtb ' + c.st[0]; b.textContent = c.st[2] + ' ' + t(c.st[1]); }
}
function vtRender() {
  const v = vtRoot(), cfg = vtCfg(), d = vtDraft(), c = vtCalc(d, cfg), recs = S.vault.recs.length;
  const fetched = vtTxBal(d.date, cfg.txCat);
  v.innerHTML = `<div class="azh"><button data-vt="close" aria-label="close">✕</button><b>🏦 ${t('جرد الخزينة')}</b><button data-vt="hist" title="${t('سجل الجرد')}">📋</button><button data-vt="cfg" title="${t('إعدادات')}">⚙️</button></div>
  <div class="azb">
   <div class="card"><div class="sect">📅 ${t('بيانات الجرد')}</div>${cfg.org || cfg.unit ? `<div class="vtorg">${esc(cfg.org)}${cfg.org && cfg.unit ? ' — ' : ''}${esc(cfg.unit)}${cfg.resp ? ' — ' + esc(cfg.resp) : ''}</div>` : ''}
    <div class="row r2"><div><div class="lbl">${t('التاريخ')}</div><input type="date" data-vk="date" value="${d.date}"></div><div><div class="lbl">${t('التوقيت')}</div><input type="time" data-vk="time" value="${d.time}"></div></div></div>
   <div class="vt3">
    <div class="card"><div class="lbl">1️⃣ ${t('رصيد الخزينة على السيستم')}</div><input inputmode="decimal" data-vk="sys" placeholder="0.00" value="${esc(d.sys)}" class="vtbig">
      <button class="btn sec" data-vt="fetch" style="margin-top:8px">🔗 ${t('اجلب من المعاملات')} (<bdi dir="ltr">${money(fetched)}</bdi>)</button>
      <div class="azs2" style="border:0;margin:8px 0 0;padding:0">ℹ️ ${t('هذا رصيد كل معاملات منجز من البداية حتى')} <bdi dir="ltr">${d.date}</bdi>${d.date !== today() ? ` — ${t('وحتى اليوم')}: <b><bdi dir="ltr">${money(vtTxBal(today(), cfg.txCat))}</bdi></b>` : ''}. ${t('أما رصيد صفحة المعاملات فهو للفترة المعروضة فقط.')}</div></div>
    <div class="card"><div class="lbl">2️⃣ ${t('إجمالي الأرصدة الفعلية')}</div><div class="vtv" id="vtAct">${mh(c.act)} <small>${t('ج.م')}</small></div></div>
    <div class="card"><div class="lbl">3️⃣ ${t('نتيجة المطابقة (الفرق)')}</div><div class="vtv" id="vtDiff">${c.has ? mh(c.diff) + ' <small>' + t('ج.م') + '</small>' : '—'}</div><span id="vtBadge" class="vtb ${c.st[0]}">${c.st[2]} ${t(c.st[1])}</span></div>
   </div>
   <div class="card"><div class="sect">📋 ${t('تفاصيل البنود والأرصدة الفعلية')}</div>
    ${cfg.items.map(it => `<div class="vtr"><div class="vti"><span class="vtic">${esc(it.icon || '▫️')}</span><div><b>${esc(it.name)}</b><small>${esc(it.hint || '')}</small></div></div><div class="vta"><input inputmode="decimal" data-vk="amt" data-id="${it.id}" placeholder="0.00" value="${esc(d.amts[it.id] ?? '')}">${it.cash ? `<button class="btn inl" data-vt="den" title="${t('جرد الفئات النقدية')}">🧮</button>` : ''}</div></div>`).join('')}
    ${d.extra.map((x, i) => `<div class="vtr x"><div class="vti" style="flex-direction:column;align-items:stretch;gap:6px"><input data-vk="xn" data-id="${i}" placeholder="${t('اسم البند')}" value="${esc(x.name)}"><input data-vk="xd" data-id="${i}" placeholder="${t('ملاحظات / بيان')}" value="${esc(x.note || '')}"></div><div class="vta"><input inputmode="decimal" data-vk="xa" data-id="${i}" placeholder="0.00" value="${esc(x.amt ?? '')}"><button class="btn inl" data-vt="xdel" data-id="${i}">✕</button></div></div>`).join('')}
    <div class="vtsum"><span>${t('الإجمالي الفعلي لجميع البنود')}</span><b id="vtTot">${mh(c.act)}</b></div>
    <button class="mzadd" data-vt="xadd">+ ${t('إضافة بند / حساب آخر (مثل: محفظة ثانية، عهدة جديدة)')}</button></div>
   <div class="card"><div class="lbl">📝 ${t('ملاحظات الجرد وتبرير الفروق (إن وجدت)')}</div><textarea data-vk="notes" rows="3" placeholder="${t('اكتب أي ملاحظات: عهدة معلقة، تحويلات لم يتم تسجيلها، أسباب العجز/الزيادة...')}">${esc(d.notes)}</textarea></div>
   <div class="row" style="margin-bottom:8px"><button class="btn" data-vt="save">💾 ${t('حفظ الجرد بالسجل')}</button><button class="btn sec" data-vt="prev">🖨️ ${t('معاينة وتقرير A5')}</button></div>
   <button class="btn sec" data-vt="reset" style="margin-bottom:24px">🔄 ${t('تفريغ النموذج لجرد جديد')}</button>
   <div class="azs2" style="text-align:center">${t('سجل الجرد')}: ${recs} ${t('محضر')}</div></div>`;
}
function vtClick(e) {
  const el = e.target.closest('[data-vt]'); if (!el) return; const a = el.dataset.vt, d = vtDraft(), cfg = vtCfg();
  if (a === 'close') vtClose();
  else if (a === 'fetch') { d.sys = String(vtTxBal(d.date, cfg.txCat)); save(); vtRender(); toast('تم جلب الرصيد من المعاملات'); }
  else if (a === 'xadd') { d.extra.push({name:'', note:'', amt:''}); save(); vtRender(); const n = v => v.querySelectorAll('[data-vk=xn]'); const l = n($('#vtv')); l[l.length - 1] && l[l.length - 1].focus(); }
  else if (a === 'xdel') { d.extra.splice(+el.dataset.id, 1); save(); vtRender(); }
  else if (a === 'den') vtDenModal();
  else if (a === 'reset') { if (!confirm(t('تفريغ النموذج الحالي؟'))) return; S.settings.vaultDraft = vtNew(); save(); vtRender(); }
  else if (a === 'save') vtSave();
  else if (a === 'prev') vtPreview(vtDraftRec());
  else if (a === 'hist') vtHist();
  else if (a === 'cfg') vtCfgModal();
}
function vtDraftRec() {
  const cfg = vtCfg(), d = vtDraft(), c = vtCalc(d, cfg);
  return {id:'', no:vtNo(d.date), date:d.date, time:d.time, resp:cfg.resp, sys:c.has ? c.sys : null, total:c.act, diff:c.has ? c.diff : null, status:c.st[1],
    items:cfg.items.map(it => ({name:it.name, hint:it.hint || '', icon:it.icon || '', amt:vtNum(d.amts[it.id])})), extra:d.extra.filter(x => x.name || vtNum(x.amt)).map(x => ({name:x.name, note:x.note || '', amt:vtNum(x.amt)})),
    notes:d.notes, den:Object.fromEntries(Object.entries(d.den || {}).filter(([, n]) => +n > 0)), cfg:{org:cfg.org, dept:cfg.dept, unit:cfg.unit, sign:cfg.sign}};
}
function vtSave() {
  const d = vtDraft(), c = vtCalc(d, vtCfg()); if (!c.act && !c.has) { toast('أدخل الأرصدة أولًا'); return; }
  if (!c.has && !confirm(t('لم تُدخل رصيد السيستم. تحفظ الجرد بدون مطابقة؟'))) return;
  const r = vtDraftRec(); r.id = uid(); r.created = Date.now(); S.vault.recs.unshift(r); S.settings.vaultDraft = vtNew(); save(); vtRender();
  openModal('✅ ' + t('تم حفظ الجرد'), `<p style="text-align:center;font-size:17px"><b>${esc(r.no)}</b><br><span class="vtb ${c.st[0]}">${c.st[2]} ${t(c.st[1])}</span>${c.has && c.diff ? `<br>${t('الفرق')}: ${mh(c.diff)} ${t('ج.م')}` : ''}</p>
   <div class="row"><button class="btn" data-a="vtPrevId" data-id="${r.id}">🖨️ ${t('معاينة التقرير')}</button>${c.has && c.diff ? `<button class="btn sec" data-a="vtFix" data-id="${r.id}">💱 ${t('سجّل الفرق في المعاملات')}</button>` : ''}</div>`);
}
function vtFix(id) {
  const r = S.vault.recs.find(x => x.id === id); if (!r || !r.diff || r.fixed) { toast('مسجَّل من قبل'); return; }
  const cfg = vtCfg(); S.tx.push({id:uid(), title:'فرق جرد الخزينة — ' + r.date, cat:cfg.txCat !== 'all' && cat(cfg.txCat) ? cfg.txCat : S.cats[0].id, date:r.date, time:r.time || '', type:r.diff > 0 ? 'in' : 'out', amount:Math.abs(r.diff), notes:'تسوية فرق الجرد ' + r.no, created:Date.now()});
  r.fixed = true; save(); closeModal(); toast('سُجّل الفرق في المعاملات'); if (ui.page === 'money') moneyPage();
}
function vtDenModal() {
  const cfg = vtCfg(), d = vtDraft(), den = cfg.denoms;
  openModal('🧮 ' + t('حاسبة الفئات النقدية'), `<p class="mut" style="margin-top:0">${t('أدخل عدد الورقات من كل فئة ويُحسب الإجمالي تلقائيًا.')}</p>
   ${den.map(n => `<div class="vtr"><div class="vti"><b>${t('فئة')} ${n}</b></div><div class="vta"><input inputmode="numeric" data-vd="${n}" placeholder="0" value="${d.den[n] || ''}"><span class="vtdt" id="vd_${n}">0</span></div></div>`).join('')}
   <div class="vtsum"><span>${t('إجمالي النقدية المحسوبة')}</span><b id="vdTot">0</b></div>
   <div class="row" style="margin-top:12px"><button class="btn" data-a="vtDenOk">${t('اعتماد المبلغ بنموذج الجرد')}</button><button class="btn sec" data-a="closeModal">${t('إلغاء')}</button></div>`);
  const m = $('#modal'), calc = () => { let tot = 0; den.forEach(n => { const c = Math.max(0, Math.floor(vtNum(m.querySelector(`[data-vd="${n}"]`).value))); tot += c * n; $('#vd_' + n).textContent = money(c * n); }); $('#vdTot').textContent = money(tot); return tot; };
  m.oninput = e => { if (e.target.dataset.vd) calc(); }; calc();
}
function vtDenOk() {
  const cfg = vtCfg(), d = vtDraft(), m = $('#modal'), den = {}; let tot = 0;
  cfg.denoms.forEach(n => { const c = Math.max(0, Math.floor(vtNum(m.querySelector(`[data-vd="${n}"]`).value))); if (c) den[n] = c; tot += c * n; });
  d.den = den; const cash = cfg.items.find(i => i.cash) || cfg.items[0]; d.amts[cash.id] = tot ? String(tot) : ''; save(); closeModal(); vtRender(); toast('تم اعتماد المبلغ');
}
function vtReportHTML(r) {
  const rtl = LANG !== 'en', num = n => `<bdi dir="ltr">${money(n)}</bdi>`, cf = r.cfg || vtCfg(), has = r.sys !== null && r.sys !== undefined;
  const nrow = r.items.length + r.extra.length + Object.keys(r.den || {}).length, fs = nrow > 18 ? 9 : nrow > 13 ? 10 : 11, pd = nrow > 18 ? 2 : nrow > 13 ? 3 : 4;
  const rows = [...r.items, ...r.extra].map((x, i) => `<tr><td>${i + 1}</td><td><b>${esc(x.name)}</b></td><td class="m">${esc(x.hint || x.note || '')}</td><td>${num(x.amt)} ${t('ج.م')}</td></tr>`).join('');
  const dn = Object.entries(r.den || {}).sort((a, b) => b[0] - a[0]);
  const res = !has ? t('لم يُدخل رصيد السيستم') : r.diff === 0 ? '✅ ' + t('نتيجة الجرد: مطابقة تامة بدون فروق') : r.diff < 0 ? '🔻 ' + t('نتيجة الجرد: عجز بقيمة') + ' ' + num(-r.diff) + ' ' + t('ج.م') : '🔺 ' + t('نتيجة الجرد: زيادة بقيمة') + ' ' + num(r.diff) + ' ' + t('ج.م');
  const cls = !has ? 'w' : r.diff === 0 ? 'o' : 'b';
  return `<!DOCTYPE html><html lang="${LANG}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(r.no)}</title><style>
  @page{size:A5;margin:9mm}*{box-sizing:border-box}body{font-family:Tahoma,"Segoe UI",Arial,sans-serif;color:#111;font-size:${fs}px;margin:0;padding:14px}
  table,tr,.box,.sg,.tot{break-inside:avoid;page-break-inside:avoid}
  .hd{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:8px;margin-bottom:10px}.hd h1{margin:0;font-size:17px}.hd p{margin:2px 0;color:#444}
  .tag{border:1.5px solid #111;border-radius:6px;padding:4px 8px;font-weight:700;font-size:11px;display:inline-block;margin-bottom:6px}
  .info{display:flex;justify-content:space-between;background:#f3f4f6;border:1px solid #d1d5db;border-radius:6px;padding:6px 8px;margin-bottom:10px}
  h3{font-size:12px;margin:10px 0 4px}table{width:100%;border-collapse:collapse}th{background:#e5e7eb;text-align:${rtl ? 'right' : 'left'};padding:${pd}px 6px;border:1px solid #9ca3af}td{padding:${pd}px 6px;border:1px solid #d1d5db}td.m{color:#555;font-size:10px}
  .tot{display:flex;justify-content:space-between;background:#f3f4f6;border:1px solid #9ca3af;border-top:2px solid #111;padding:5px 8px;font-weight:700;margin-bottom:8px}
  .box{border:1px solid #9ca3af;border-radius:6px;padding:6px 8px}.box div{display:flex;justify-content:space-between;padding:3px 0}.box .res{display:block;text-align:center;font-weight:700;padding:6px;margin-top:4px;border-radius:5px}.res.o{background:#dcfce7;color:#166534}.res.b{background:#fee2e2;color:#991b1b}.res.w{background:#fef3c7;color:#92400e}
  .sg{display:flex;justify-content:space-between;margin-top:34px;text-align:center}.sg div{width:30%;border-top:1px dashed #6b7280;padding-top:4px;font-size:10px}.sg b{display:block;font-size:11px}small{color:#555}
  </style></head><body>
  <div class="hd"><div><h1>${esc(cf.org || t('جرد الخزينة'))}</h1>${cf.dept ? `<p><b>${esc(cf.dept)}</b></p>` : ''}${cf.unit ? `<p>${esc(cf.unit)}</p>` : ''}</div><div style="text-align:${rtl ? 'left' : 'right'}"><span class="tag">${t('محضر جرد خزينة')}</span><p>${t('التاريخ')}: <bdi dir="ltr">${r.date}</bdi></p><p>${t('الوقت')}: <bdi dir="ltr">${r.time || ''}</bdi></p></div></div>
  <div class="info"><span>${t('المسؤول')}: ${esc(r.resp || '')}</span><span>${t('رقم المحضر')}: <bdi dir="ltr">${esc(r.no)}</bdi></span></div>
  <h3>${t('أولًا: بيان الأرصدة الفعلية الموجودة بالخزينة')}</h3>
  <table><tr><th style="width:24px">${t('م')}</th><th>${t('البند / القناة')}</th><th>${t('تفاصيل')}</th><th>${t('المبلغ الفعلي')}</th></tr>${rows}</table>
  <div class="tot"><span>${t('إجمالي الأرصدة الفعلية')}</span><span>${num(r.total)} ${t('ج.م')}</span></div>
  ${dn.length ? `<h3>${t('تفصيل الفئات النقدية')}</h3><table><tr><th>${t('الفئة')}</th><th>${t('العدد')}</th><th>${t('الإجمالي')}</th></tr>${dn.map(([n, c]) => `<tr><td>${n}</td><td>${c}</td><td>${num(n * c)}</td></tr>`).join('')}</table>` : ''}
  <h3>${t('ثانيًا: مطابقة رصيد السيستم والنتيجة')}</h3>
  <div class="box"><div><span>${t('رصيد الخزينة على السيستم')}</span><b>${has ? num(r.sys) + ' ' + t('ج.م') : '—'}</b></div><div><span>${t('الفرق (الفعلي - السيستم)')}</span><b>${has ? num(r.diff) + ' ' + t('ج.م') : '—'}</b></div><div class="res ${cls}">${res}</div></div>
  ${r.notes ? `<h3>${t('ملاحظات الجرد')}</h3><div class="box" style="white-space:pre-wrap">${esc(r.notes)}</div>` : ''}
  <div class="sg">${(cf.sign || []).slice(0, 3).map(s => `<div><b>${esc(s.role)}</b>${esc(s.name || '')}</div>`).join('')}</div></body></html>`;
}
function vtPreview(r) {
  const html = vtReportHTML(r); vtLast = html;
  openModal('🖨️ ' + t('معاينة تقرير الجرد (A5)'), `<iframe id="vtfr" style="width:100%;height:60vh;border:1px solid var(--bd);border-radius:10px;background:#fff"></iframe><div class="row" style="margin-top:10px"><button class="btn" data-a="vtPrint">🖨️ ${t('طباعة / حفظ PDF')}</button><button class="btn sec" data-a="closeModal">${t('إغلاق')}</button></div>`);
  $('#vtfr').srcdoc = html;
}
let vtLast = '';
function vtHist() {
  const L = S.vault.recs.slice().sort((a, b) => (b.date + (b.time || '') + b.created).localeCompare(a.date + (a.time || '') + a.created));
  openModal('📋 ' + t('سجل الجرد') + ' (' + L.length + ')', (L.length ? L.map(r => { const has = r.diff !== null && r.diff !== undefined, k = !has ? 'wait' : r.diff === 0 ? 'ok' : r.diff < 0 ? 'lack' : 'over';
    return `<div class="vtr"><div class="vti"><div><b><bdi dir="ltr">${r.date} ${r.time || ''}</bdi></b><small>${esc(r.no)} • ${t('الفعلي')} ${mh(r.total)}</small></div></div><div class="vta"><span class="vtb ${k}">${has ? (r.diff === 0 ? t('مطابقة') : (r.diff < 0 ? t('عجز') : t('زيادة')) + ' ' + money(Math.abs(r.diff))) : '—'}</span><button class="btn inl" data-a="vtPrevId" data-id="${r.id}">👁</button><button class="btn inl" data-a="vtDelRec" data-id="${r.id}">🗑</button></div></div>`; }).join('') : `<p class="mut">${t('لا توجد محاضر محفوظة بعد.')}</p>`)
    + (L.length ? `<button class="btn sec" data-a="vtCsv" style="margin-top:10px">⬇️ ${t('تصدير السجل CSV')}</button>` : ''));
}
function vtCsv() {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = S.vault.recs.slice().sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).map(r => [r.no, r.date, r.time, r.total, r.sys ?? '', r.diff ?? '', r.status, r.notes].map(q).join(','));
  download('munjez-vault-' + today() + '.csv', '﻿' + [['الرقم', 'التاريخ', 'الوقت', 'الإجمالي الفعلي', 'رصيد السيستم', 'الفرق', 'النتيجة', 'ملاحظات'].map(q).join(','), ...rows].join('\r\n'), 'text/csv;charset=utf-8');
}
function vtCfgModal() {
  const c = vtCfg(), ln = a => a.join('\n');
  openModal('⚙️ ' + t('إعدادات جرد الخزينة'), `<div class="lbl">${t('اسم الجهة')}</div><input id="vcOrg" value="${esc(c.org)}"><div class="lbl">${t('الإدارة / القسم')}</div><input id="vcDept" value="${esc(c.dept)}"><div class="lbl">${t('اسم الخزينة')}</div><input id="vcUnit" value="${esc(c.unit)}"><div class="lbl">${t('المسؤول عن الخزينة')}</div><input id="vcResp" value="${esc(c.resp)}">
  <div class="lbl">${t('البنود (سطر لكل بند: رمز | الاسم | التفاصيل | نقد). اكتب «نقد» في آخر سطر النقدية لتظهر حاسبة الفئات')}</div><textarea id="vcItems" rows="6">${esc(ln(c.items.map(i => [i.icon || '', i.name, i.hint || '', i.cash ? 'نقد' : ''].join(' | ').replace(/( \| )+$/, ''))))}</textarea>
  <div class="lbl">${t('التوقيعات (سطر لكل توقيع: الوظيفة | الاسم)')}</div><textarea id="vcSign" rows="3">${esc(ln(c.sign.map(s => s.role + ' | ' + (s.name || ''))))}</textarea>
  <div class="lbl">${t('فئات النقد (مفصولة بفواصل)')}</div><input id="vcDen" value="${c.denoms.join(', ')}">
  <div class="lbl">${t('فئة المعاملات المرتبطة بالرصيد (للجلب والتسوية)')}</div><select id="vcCat"><option value="all">${t('كل الفئات')}</option>${S.cats.map(x => `<option value="${x.id}" ${c.txCat === x.id ? 'selected' : ''}>${esc(catName(x.id))}</option>`).join('')}</select>
  <div class="row" style="margin-top:12px"><button class="btn" data-a="vtCfgOk">${t('حفظ')}</button><button class="btn sec" data-a="closeModal">${t('إلغاء')}</button></div>`);
}
function vtCfgOk() {
  const g = id => $('#' + id).value.trim(), old = vtCfg().items;
  const items = g('vcItems').split('\n').map(l => l.split('|').map(x => x.trim())).filter(p => p[0] || p[1]).map(p => { const hasIcon = p.length > 1 && p[0].length <= 4 && !/[؀-ۿ\w]{3,}/.test(p[0]); const a = hasIcon ? p : ['', ...p]; const nm = a[1] || a[0]; const o = old.find(i => i.name === nm); return {id:o ? o.id : 'i' + uid(), icon:a[0], name:nm, hint:a[2] || '', cash:/نقد/.test(a[3] || '')}; });
  if (!items.length) { toast('أضف بندًا واحدًا على الأقل'); return; }
  const sign = g('vcSign').split('\n').map(l => l.split('|').map(x => x.trim())).filter(p => p[0]).map(p => ({role:p[0], name:p[1] || ''}));
  const denoms = g('vcDen').split(/[,،\s]+/).map(x => Math.abs(vtNum(x))).filter(Boolean).sort((a, b) => b - a);
  S.settings.vault = {...S.settings.vault, org:g('vcOrg'), dept:g('vcDept'), unit:g('vcUnit'), resp:g('vcResp'), items, sign:sign.length ? sign : VT_DEF.sign, denoms:denoms.length ? denoms : VT_DEF.denoms, txCat:$('#vcCat').value};
  save(); closeModal(); vtRender(); toast('تم الحفظ');
}

const H = {
  page:id => { if (id === 'mizan') { ui.mzDate = today(); ui.mzTab = 'day'; } showPage(id); },
  mzTab:id => { ui.mzTab = id; renderMizan(); },
  mzRange:id => { ui.mzRange = id; renderMizan(); },
  mzPrev:() => { ui.mzDate = ui.mzTab === 'an' ? (ui.mzRange === 'week' ? addDays(ui.mzDate, -7) : addMonths(ui.mzDate, -1)) : addDays(ui.mzDate, -1); renderMizan(); },
  mzNext:() => { ui.mzDate = ui.mzTab === 'an' ? (ui.mzRange === 'week' ? addDays(ui.mzDate, 7) : addMonths(ui.mzDate, 1)) : addDays(ui.mzDate, 1); renderMizan(); },
  mzYest:() => { ui.mzDate = addDays(today(), -1); renderMizan(); },
  mzToday:() => { ui.mzDate = today(); renderMizan(); },
  mzPick:() => { const d = $('#mzdp'); try { d.showPicker(); } catch (e) { d.click(); } },
  mzGoDay:id => { ui.mzDate = id; ui.mzTab = 'day'; renderMizan(); },
  mzJump:id => { ui.mzFold[id] = false; renderMizan(); const e = $('#mzs_' + id); if (e) e.scrollIntoView({behavior:'smooth', block:'start'}); },
  mzFold:id => { ui.mzFold[id] = !ui.mzFold[id]; renderMizan(); },
  mzCheck:id => { const r = mzGet(ui.mzDate, true); r.v[id] = r.v[id] === 1 ? 0 : 1; save(); renderMizan(); },
  mzOpt:(id, el) => { const r = mzGet(ui.mzDate, true); r.v[id] = +el.dataset.i; save(); renderMizan(); },
  mzMode:(id, el) => { const r = mzGet(ui.mzDate, true); r.modes[id] = el.dataset.m; save(); renderMizan(); },
  mzOff:id => { const r = mzGet(ui.mzDate, true); r.off[id] = !r.off[id]; save(); renderMizan(); },
  mzSkip:(id, el) => { const r = mzGet(ui.mzDate, true); r.skip[id] = el.dataset.v === 'no'; save(); renderMizan(); },
  mzReset:() => { if (!confirm(LANG === 'en' ? 'Reset this day?' : 'مسح تقييم اليوم ده والبدء من جديد؟')) return; delete S.mz.days[ui.mzDate]; save(); renderMizan(); },
  mzCopy:() => mzCopy(),
  mzItemNew:id => mzItemModal(id),
  mzItemEdit:id => { const f = mzFind(id); if (f) mzItemModal(f.sec.id, id); },
  mzItemSave:(id, el) => mzItemSave(id, el.dataset.s), mzItemDel:(id, el) => mzItemDel(id, el.dataset.s),
  mzSecNew:() => mzSecModal(), mzSecEdit:id => mzSecModal(id), mzSecSave:id => mzSecSave(id), mzSecDel:id => mzSecDel(id),
  mzType:id => { ui.mzType = id; document.querySelectorAll('#mtseg button').forEach(b => b.classList.toggle('on', b.dataset.id === id)); $('#mpts').hidden = id !== 'check'; $('#mopt').hidden = id !== 'choice'; },
  chipTog:(id, el) => el.classList.toggle('on'),
  mzSnooze:(id, el) => { S.mz.snz[id] = Date.now() + 10 * 60000; save(); el.closest('.hl').remove(); if (!$('#modal .hl')) closeModal(); },
  mzRemDone:(id, el) => {
    const f = mzFind(id);
    if (f && f.it.type === 'check') { const r = mzGet(today(), true); r.v[id] = 1; save(); if (ui.page === 'mizan' && ui.mzDate === today()) renderMizan(); el.closest('.hl').remove(); if (!$('#modal .hl')) closeModal(); }
    else { closeModal(); ui.mzDate = today(); ui.mzTab = 'day'; showPage('mizan'); }
  },
  agenda:() => { ui.agenda = !ui.agenda; try { localStorage.setItem('munjez_agenda', ui.agenda ? '1' : ''); } catch (e) {} renderList(); },
  tplSave:() => tplFromForm(), tplNew:() => tplModal(), tplEdit:id => tplModal(id), tplDo:id => tplDo(id),
  tplDel:id => { if (!confirm(LANG === 'en' ? 'Delete template?' : 'حذف القالب؟')) return; S.templates = S.templates.filter(q => q.id !== id); save(); settingsPage(); },
  mPrev:() => { [ui.mFrom, ui.mTo] = mb(addMonths(ui.mFrom.slice(0, 8) + '01', -1)); $('#mf').value = ui.mFrom; $('#mt').value = ui.mTo; renderMoneyPage(); },
  mNext:() => { [ui.mFrom, ui.mTo] = mb(addMonths(ui.mFrom.slice(0, 8) + '01', 1)); $('#mf').value = ui.mFrom; $('#mt').value = ui.mTo; renderMoneyPage(); },
  mType:id => { ui.mType = id; document.querySelectorAll('#mtype button').forEach(b => { const on = b.dataset.id === id; b.className = on ? 'on ' + (id === 'all' ? '' : id) : ''; }); renderMoneyPage(); },
  txNew:() => txModal(), txEdit:id => txModal(id), txSave:id => txSave(id), txDel:id => txDel(id),
  xType:id => { ui.xType = id; document.querySelectorAll('#xtype button').forEach(b => { const on = b.dataset.id === id; b.className = on ? 'on ' + id : ''; }); },
  mCsv:() => download('munjez-transactions-' + today() + '.csv', txCSV(rangeStats(ui.mFrom, ui.mTo, mFilters())), 'text/csv;charset=utf-8'),
  mPdf:() => txPdf(),
  subTime:(id, el) => subTimeModal(id, +el.dataset.i),
  subTimeSave:(id, el) => { T(id).subs[+el.dataset.i].time = $('#stm').value || ''; save(); closeModal(); refreshHome(); },
  subTimeClear:(id, el) => { T(id).subs[+el.dataset.i].time = ''; save(); closeModal(); refreshHome(); },
  remSnooze:(id, el) => { const x = T(id); x.reminded = false; x.snooze = Date.now() + 10 * 60000; save(); el.closest('.hl').remove(); if (!$('#modal .hl')) closeModal(); },
  remDone:(id, el) => { const x = T(id); if (x && !x.done) { setDone(x, true); x.subs.forEach(s => { if (!s.d) { s.d = true; s.doneAt = nowHM(); } }); save(); refreshCurrent(); } el.closest('.hl').remove(); if (!$('#modal .hl')) closeModal(); },
  pushOn:() => pushEnable(($('#pushUrl') || {}).value), pushOff:() => pushDisable(), pushTest:() => pushTest(),
  notifEnable:() => { if (!('Notification' in window)) return toast('غير مدعوم في المتصفح ده'); Notification.requestPermission().then(() => settingsPage()); },
  notifTest:() => { sysNotify('🔔 ' + t('منجز'), t('ده تنبيه تجريبي'), 'test'); beep(); toast('تم إرسال تنبيه تجريبي'); },
  themeToggle:() => { const dark = document.documentElement.dataset.theme === 'dark'; S.settings.theme = dark ? 'light' : 'dark'; save(); savePrefs(); applyTheme(); },
  theme:id => { S.settings.theme = id; save(); savePrefs(); applyTheme(); settingsPage(); },
  lang:() => { S.settings.lang = LANG === 'en' ? 'ar' : 'en'; LANG = S.settings.lang; save(); savePrefs(); shell(); },
  syncNow:async () => { toast('جارٍ المزامنة...'); const ok = await cloudSync(); toast(ok ? 'تمت المزامنة ✅' : 'تعذّرت المزامنة'); settingsPage(); },
  google:() => googleSignIn(), guest:() => enterGuest(), signOut:() => signOut(),
  closeModal:() => closeModal(),
  migrate:() => migrateGuest(true), noMigrate:() => migrateGuest(false),
  prevDay:() => setDate(addDays(ui.date, -1)), nextDay:() => setDate(addDays(ui.date, 1)), goToday:() => setDate(today()),
  pickDate:() => { const d = $('#dp'); try { d.showPicker(); } catch (e) { d.click(); } },
  catSel:id => { ui.cat = id; refreshHome(); },
  addCat:() => addCatModal(),
  saveCat:() => {
    const n = $('#cn').value.trim(); if (!n) return; const c = {id:'c_' + uid(), name:n, color:$('#cc').value}; S.cats.push(c); save(); closeModal();
    if (ui.page === 'home') { ui.cat = c.id; refreshHome(); } else refreshAll();
  },
  delCat:id => { if (!confirm(LANG === 'en' ? 'Delete category?' : 'حذف الفئة؟ المهام اللي فيها هتفضل بدون فئة.')) return; S.cats = S.cats.filter(c => c.id !== id); if (ui.cat === id) ui.cat = 'all'; save(); refreshAll(); },
  filter:id => { ui.filter = id; ui.agenda = false; try { localStorage.setItem('munjez_agenda', ''); } catch (e) {} refreshHome(); },
  toTop:() => window.scrollTo({top:0, behavior:'smooth'}), toggle:id => toggleTask(id), subToggle:(id, el) => toggleSub(id, +el.dataset.i),
  subDel:(id, el) => { const x = T(id); x.subs.splice(+el.dataset.i, 1); syncDone(x); save(); refreshHome(); },
  vtOpen:() => vtGate(vtOpen), vtPrevId:id => { const r = S.vault.recs.find(x => x.id === id); if (r) vtPreview(r); }, vtPrint:() => { if (vtLast) printHTML(vtLast); }, vtFix:id => vtFix(id), vtDenOk:() => vtDenOk(), vtCsv:() => vtCsv(), vtCfgOk:() => vtCfgOk(),
  vtDelRec:id => { if (!confirm(t('حذف هذا المحضر من السجل؟'))) return; const dx = S.vault.recs.find(x => x.id === id); if (dx) trashAdd('vault', dx, dx.no + ' — ' + dx.date); S.vault.recs = S.vault.recs.filter(x => x.id !== id); save(); vtHist(); },
  openSub:id => { ui.openSub = id; renderList(); const i = $('#subin'); if (i) i.focus(); }, addSub:id => addSub(id),
  tmr:id => moveTask(id, addDays(T(id).date, 1)), toToday:id => moveTask(id, today()),
  del:id => delTask(id), edit:id => editModal(id), saveEdit:id => saveEdit(id),
  focusFor:id => { fo.taskId = id; focusModal(); }, focusOpen:() => focusModal(),
  focusGo:() => { fo.taskId = $('#ftask') ? $('#ftask').value : fo.taskId; fo.running ? focusPause() : focusStart(); },
  focusReset:() => focusReset(),
  prio:id => { ui.prio = id; document.querySelectorAll('#prio button').forEach(b => b.classList.toggle('on', b.dataset.id === id)); },
  ntype:id => { ui.ntype = id; document.querySelectorAll('#ntype button').forEach(b => { const on = b.dataset.id === id; b.classList.toggle('on', on); }); },
  addTask:id => addTask(id === 'more'), addOpen:() => openAdd(),
  chart:() => { ui.chart = !ui.chart; if (ui.page === 'money') renderMoneyPage(); else renderMoney(); },
  calPrev:() => { ui.calMonth = addMonths(ui.calMonth.slice(0, 8) + '01', -1); achPage(); }, calNext:() => { ui.calMonth = addMonths(ui.calMonth.slice(0, 8) + '01', 1); achPage(); },
  calDay:id => { ui.filter = 'day'; ui.cat = 'all'; ui.date = id; showPage('home'); },
  expPdf:() => expPdf(), expCsv:() => expCsv(false), expAllCsv:() => expCsv(true),
  expJson:() => bkExport(), bkNow:() => { bkExport(); closeModal(); }, bkLater:() => { S.settings.bkSnooze = addDays(today(), 2); save(); closeModal(); },
  rollOpt:() => { S.settings.rollover = S.settings.rollover === false; save(); settingsPage(); }, rollKeep:id => rollKeep(id),
  snapOpen:() => snapModal(), snapRestore:id => snapRestore(id), snapDone:id => snapDone(id), trOpen:() => trashModal(), trRestore:id => trashRestore(id),
  trDel:id => { S.trash = S.trash.filter(x => x.id !== id); save(); trashModal(); }, trEmpty:() => { if (!confirm(t('إفراغ السلة نهائيًا؟'))) return; S.trash = []; save(); trashModal(); }, vtPinOk:() => vtPinOk(),
  importPick:() => $('#imf').click(),
  doImport:() => { const r = mergeImport(pendingImport); pendingImport = null; closeModal(); refreshAll(); toast(`${t('تم استيراد')} ${r.added}`); },
  moneyMode:id => { S.settings.moneyMode = id; save(); settingsPage(); },
  pin:() => pinModal(),
  pinOn:async () => { const a = $('#pin1').value, b = $('#pin2').value; if (!/^\d{4}$/.test(a)) return toast('اكتب 4 أرقام'); if (a !== b) return toast('الرقمين مش متطابقين'); S.settings.pin = await hashPin(a); save(); closeModal(); settingsPage(); toast('تم تفعيل القفل'); },
  pinOff:async () => { if (await hashPin($('#pin1').value) !== S.settings.pin) return toast('رقم سري خطأ'); S.settings.pin = null; save(); closeModal(); settingsPage(); toast('تم إلغاء القفل'); },
  privacy:() => openModal(t('سياسة الخصوصية'), `<p>${t('سياسة الخصوصية: بياناتك تتحفظ على جهازك فقط (وعلى حسابك السحابي لو سجلت بجوجل). لا تُباع ولا يشاهدها أحد غيرك، وتُحذف بحذف الحساب. لا نخزّن كلمة سر جوجل نهائياً. لا توجد إعلانات.')}</p>`),
  rate:() => openModal('⭐ ' + t('قيّم التطبيق'), `<div style="text-align:center;font-size:40px">${[1, 2, 3, 4, 5].map(n => `<button data-a="star" data-id="${n}" style="font-size:40px">⭐</button>`).join('')}</div>`),
  star:id => { localStorage.setItem('munjez_rating', id); closeModal(); toast('شكراً لتقييمك!'); },
  install:async () => { if (!deferredInstall) { toast(LANG === 'en' ? 'Use the browser menu ⋮ → Install app' : 'من قائمة المتصفح ⋮ ← تثبيت التطبيق'); return; } deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; const b = $('#instBtn'); if (b) b.hidden = true; }
};

