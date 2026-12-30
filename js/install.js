/* "Install our app": adds the site to the home screen like an app, without an app store. */
(() => {
  navigator.serviceWorker?.register('/sw.js').catch(() => {});
  const buttons = $$('[data-install]'), box = $('#install');
  if (!buttons.length) return;
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), phone = ios || /Android/.test(ua);
  const inApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let ask = null;                      // the browser's own install question, when it offers one
  const show = on => buttons.forEach(b => { b.hidden = !on; });
  show(phone && !inApp);               // on a computer, only when the browser can install it
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; show(!inApp); });
  addEventListener('appinstalled', () => { ask = null; show(false); if (box.open) box.close(); });
  const STEPS = ios
    ? ['Open this page in Safari.', 'Tap the Share button, the square with an arrow pointing up.', 'Tap Add to Home Screen, then Add.']
    : ['Open this page in Chrome.', 'Tap the three dots at the top right.', 'Tap Install app or Add to Home screen, then Install.'];
  buttons.forEach(b => b.addEventListener('click', async () => {
    if (ask) { const e = ask; ask = null; try { await e.prompt(); return; } catch { /* show the steps instead */ } }
    $('#installSteps').innerHTML = STEPS.map(s => `<li>${s}</li>`).join('');
    box.showModal();
  }));
  $('#closeInstall').addEventListener('click', () => box.close());
})();
