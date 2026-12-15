'use strict';
/* ============ إشعارات الخلفية (Web Push عبر خادم Cloudflare الخاص بك) ============ */
const PUSH_FLAG = 'munjez_push_on';
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushOn = () => { try { return localStorage.getItem(PUSH_FLAG) === '1'; } catch (e) { return false; } };
const pushBase = () => String((S && S.settings.pushUrl) || '').trim().replace(/\/+$/, '');
const pushU8 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const r = atob(s), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; };
function pushKey() {
  if (!S.settings.pushKey) {
    const a = crypto.getRandomValues(new Uint8Array(24)); let s = ''; a.forEach(c => s += String.fromCharCode(c));
    S.settings.pushKey = btoa(s).replace(/\+/g, '-').replace(/\//g, '_'); save();
  }
  return S.settings.pushKey;
}
// قائمة التذكيرات القادمة (مهام + بنود تألق) — الخادم يرسلها في وقتها
function pushList() {
  const now = Date.now(), lim = now + 14 * 86400000, L = [];
  S.tasks.forEach(x => {
    if (x.done || x.reminded) return;
    const at = remindAt(x); if (at == null || at <= now || at > lim) return;
    L.push({id:'t:' + x.id, at, title:'🔔 ' + x.title, body:(x.time ? '⏰ ' + fmtTime(x.time) + ' — ' : '') + catName(x.cat), tag:'munjez-' + x.id});
  });
  try {
    const td = today(), rec = mzGet(td);
    for (let i = 0; i < 7; i++) {
      const day = addDays(td, i);
      S.mz.sections.forEach(sec => sec.items.forEach(it => {
        if (!it.rt) return;
        const [hh, mm] = it.rt.split(':').map(Number), d = pd(day); d.setHours(hh, mm, 0, 0); const at = d.getTime();
        if (at <= now) return;
        if (i === 0 && (!mzCounted(sec, it, td, rec) || mzEarn(it, rec) > 0)) return;
        if (i === 0 && S.mz.fired && S.mz.fired[td] && S.mz.fired[td][it.id]) return;
        L.push({id:'m:' + it.id + ':' + day, at, title:'🔔 ' + it.name, body:(sec.icon || '') + ' ' + sec.name, tag:'munjez-mz' + it.id});
      }));
    }
  } catch (e) {}
  return L.sort((a, b) => a.at - b.at).slice(0, 150);
}
let pushTm = null, pushLast = '', pushErr = '';
const pushStep = (st, p) => p.catch(e => { throw new Error(st + ': ' + ((e && (e.name && e.name !== 'Error' ? e.name + ' ' : '') + (e.message || '')) || e)); });
function pushQueue() { if (!S || !pushOn()) return; clearTimeout(pushTm); pushTm = setTimeout(() => pushSync(), 4000); }
async function pushPost(path, body) {
  const r = await pushStep('الخادم ' + path, fetch(pushBase() + path, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)}));
  if (!r.ok) { let m = ''; try { m = (await r.json()).error || ''; } catch (e) {} throw new Error('الخادم ' + path + ': HTTP ' + r.status + ' ' + m); }
  return r.json();
}
async function pushSub(create) {
  const reg = await pushStep('عامل الخدمة', Promise.race([navigator.serviceWorker.ready, new Promise((_, rj) => setTimeout(() => rj(new Error('لم يبدأ عامل الخدمة — أعد تحميل الصفحة')), 8000))]));
  let sub = await reg.pushManager.getSubscription();
  if (!sub && create) {
    const k = await pushStep('رابط الخادم /vapid', fetch(pushBase() + '/vapid').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => { if (!j.key) throw new Error('الخادم بلا مفتاح VAPID (راجع الأسرار)'); return j; }));
    sub = await pushStep('اشتراك المتصفح', reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:pushU8(k.key)}));
  }
  return sub;
}
async function pushSync(force) {
  if (!S || !pushOn() || !pushBase() || !navigator.onLine) return false;
  try {
    if (Notification.permission !== 'granted') return false;
    const sub = await pushSub(true); if (!sub) return false;
    const reminders = pushList(), sig = JSON.stringify(reminders) + sub.endpoint;
    if (!force && sig === pushLast) return true;
    await pushPost('/sync', {key:pushKey(), sub:sub.toJSON(), reminders});
    pushLast = sig; return true;
  } catch (e) { pushErr = String(e && e.message || e); return false; }
}
async function pushEnable(url) {
  if (!pushSupported()) return toast('جهازك أو متصفحك لا يدعم إشعارات الخلفية (على الآيفون ثبّت التطبيق على الشاشة الرئيسية أولًا)');
  url = String(url || '').trim().replace(/\/+$/, '');
  if (!/^https:\/\/[^\s]+$/.test(url)) return toast('اكتب رابط الخادم كاملًا (يبدأ بـ https://)');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { settingsPage(); return toast('لم يُسمح بالإشعارات — فعّلها من إعدادات الموقع'); }
  S.settings.pushUrl = url; save();
  try {
    try { localStorage.setItem(PUSH_FLAG, '1'); } catch (e) {}
    const ok = await pushSync(true);
    if (!ok) throw new Error(pushErr || 'sync');
    toast('✅ تم تفعيل إشعارات الخلفية');
  } catch (e) { try { localStorage.removeItem(PUSH_FLAG); } catch (e2) {} const m = document.createElement('div'); m.className = 'toast'; m.style.cssText = 'max-width:92vw;white-space:normal;direction:rtl'; m.textContent = 'تعذّر التفعيل — ' + String(e.message || e); document.body.appendChild(m); setTimeout(() => m.remove(), 9000); }
  settingsPage();
}
async function pushDisable() {
  try { const sub = await pushSub(false); if (sub) { try { await pushPost('/unsub', {key:pushKey(), endpoint:sub.endpoint}); } catch (e) {} await sub.unsubscribe(); } } catch (e) {}
  try { localStorage.removeItem(PUSH_FLAG); } catch (e) {} pushLast = '';
  toast('أُوقفت إشعارات الخلفية على هذا الجهاز'); settingsPage();
}
async function pushTest() {
  if (!pushOn()) return toast('فعّل إشعارات الخلفية أولًا');
  await pushSync(true);
  try { const r = await pushPost('/test', {key:pushKey()}); toast(r.sent ? 'أُرسل إشعار تجريبي من الخادم — أغلق التطبيق وانتظر ثوانٍ' : 'الخادم لا يجد جهازًا مسجّلًا'); } catch (e) { toast('تعذّر الاتصال بالخادم'); }
}
function pushCard() {
  const on = pushOn(), sup = pushSupported();
  return `<div class="card"><div class="sect">📲 ${t('إشعارات الخلفية')}</div>
  <p style="font-size:13px;color:var(--mut);margin:0 0 8px">${t('تصلك التنبيهات حتى لو التطبيق مقفول تمامًا، عبر خادم مجاني خاص بك على Cloudflare.')}</p>
  ${sup ? '' : `<p style="font-size:13px;color:#b45309;margin:0 0 8px">${t('غير مدعومة هنا. على الآيفون: افتح التطبيق من الشاشة الرئيسية بعد «إضافة إلى الشاشة الرئيسية» (iOS 16.4 أو أحدث).')}</p>`}
  <div class="set"><span>${t('الحالة على هذا الجهاز')}</span><b>${on ? '✅ ' + t('مفعّلة') : t('غير مفعّلة')}</b></div>
  <input id="pushUrl" dir="ltr" placeholder="https://munjez-push.xxxx.workers.dev" value="${esc(S.settings.pushUrl || '')}" style="margin:8px 0">
  <div class="row">${on ? `<button class="btn sec" data-a="pushOff">${t('إيقاف')}</button><button class="btn" data-a="pushTest">${t('إشعار تجريبي من الخادم')}</button>` : `<button class="btn" data-a="pushOn">${t('تفعيل')}</button>`}</div>
  <p style="font-size:12px;color:var(--mut);margin:8px 0 0">${t('يُرسَل إلى الخادم عنوان المهام وموعد التنبيه فقط. فعّلها على كل جهاز تريد وصول الإشعارات إليه.')}</p></div>`;
}
