'use strict';
/* ============ التشغيل ============ */
(function init() {
  try { ui.agenda = localStorage.getItem('munjez_agenda') === '1'; } catch (e) {}
  try { const ss = JSON.parse(localStorage.getItem('munjez_session') || 'null'); if (ss && ss.mode) session = ss; } catch (e) {}
  if (FIREBASE_CONFIG && localStorage.getItem('munjez_redir')) {
    localStorage.removeItem('munjez_redir');
    loadFirebase().then(() => fb.auth.getRedirectResult()).then(r => { if (r && r.user) onGoogleUser(r.user); }).catch(() => {});
  }
  if (!session) { showLogin(); } else { loadData(); startApp(); }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
