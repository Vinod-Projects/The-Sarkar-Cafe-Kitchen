(() => {
  let id = '', timer;
  const recent = myOrders();
  if (recent.length) {
    $('#recent').innerHTML = 'Your orders: ' + recent.map(x => `<a href="/track?id=${x}">${x}</a>`).join(' ');
    $('#recent').hidden = false;
  }
  const error = m => { $('#err').textContent = m || ''; $('#err').hidden = !m; };

  function draw(o) {
    $('#tid').textContent = o.id;
    $('#meta').textContent = `${o.mode} order, placed ${when(o.created)}${o.pickup ? ', pickup at ' + o.pickup : ''}`;
    const now = stepName(o.status, o.mode);
    if ($('#now').textContent !== now) $('#now').textContent = now;   // announce changes only
    const at = STEPS.indexOf(o.status), off = o.status === 'cancelled';
    const list = off ? [...STEPS.filter(s => o.times[s]), 'cancelled'] : STEPS;
    $('#steps').innerHTML = list.map((s, i) => {
      const state = off ? (s === 'cancelled' ? 'off' : 'past') : i < at || o.status === 'done' ? 'past' : i === at ? 'here' : 'next';
      return `<li class="${state}"${s === o.status ? ' aria-current="step"' : ''}><b>${stepName(s, o.mode)}</b>${o.times[s] ? `<span>${when(o.times[s])}</span>` : ''}</li>`;
    }).join('');
    $('#items').innerHTML = o.items.map(l => `<li><span class="name">${l.qty} x ${esc(l.name)}</span><span class="price">${l.price == null ? '' : rs(l.price * l.qty)}</span></li>`).join('');
    $('#total').textContent = totalText(o);
    $('#ask').href = waLink(`Hello, I have a question about my order ${o.id}.`);
    pay(o); $('#order').hidden = false;
  }

  /* UPI appears once the kitchen has confirmed the order and its amount, if config.js has a UPI ID */
  let drawn = '';
  function pay(o) {
    const show = !!C.upiId && o.total > 0 && ['confirmed', 'preparing', 'ready'].includes(o.status);
    $('#upi').hidden = !show; if (!show) return;
    const link = `upi://pay?pa=${C.upiId}${C.upiName ? `&pn=${encodeURIComponent(C.upiName)}` : ''}&am=${o.total}&cu=INR&tn=${encodeURIComponent('Order ' + o.id)}`;
    if (link === drawn) return; drawn = link;
    $('#upiAmt').textContent = rs(o.total); $('#upiLink').href = link; $('#qr').textContent = '';
    const qr = () => { const q = window.qrcode(0, 'M'); q.addData(link); q.make(); $('#qr').innerHTML = q.createSvgTag({ cellSize: 5, margin: 20, scalable: true, alt: 'UPI payment QR code' }); };
    if (window.qrcode) return qr();
    const s = document.createElement('script'); s.src = '/js/vendor/qrcode.js'; s.onload = qr; document.head.append(s);
  }
  $('#copyUpi').addEventListener('click', async e => {
    try { await navigator.clipboard.writeText(C.upiId); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Copy failed, use the ID above'; }
  });

  async function load() {
    clearTimeout(timer); const asked = id; let again = true;
    try {
      const o = await api('/orders/' + encodeURIComponent(id));
      if (asked !== id) return;
      draw(o); error(''); again = !['done', 'cancelled'].includes(o.status);
    } catch (e) {
      if (asked !== id) return;
      if (e.status === 404 || e.status === 400) { $('#order').hidden = true; again = false; }
      error(e.message);
    }
    if (again) timer = setTimeout(load, 15000);
  }
  function track(v) {
    const x = v.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const day = /^(?:TSK)?(\d{4})(\d{3,4})$/.exec(x), old = /^(?:SK)?([A-Z0-9]{6})$/.exec(x);   // old: IDs such as SK-7KM4PX, used at first
    clearTimeout(timer); id = day ? `TSK_${day[1]}_${day[2]}` : old ? 'SK-' + old[1] : ''; $('#oid').value = id || v; $('#order').hidden = true; error('');
    if (!id) return error('An order ID looks like TSK_2912_001. Check yours and try again.');
    history.replaceState(null, '', '/track?id=' + id); load();
  }
  $('#find').addEventListener('submit', e => { e.preventDefault(); track($('#oid').value); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#order').hidden) load(); });
  const first = new URLSearchParams(location.search).get('id') || recent[0];
  if (first) track(first);
})();
