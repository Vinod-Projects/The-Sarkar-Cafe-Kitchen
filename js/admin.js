(() => {
  let show = 'active', orders = [], timer, last = '';
  const error = m => { $('#err').textContent = m || ''; $('#err').hidden = !m; };
  const signedIn = on => { $('#login').hidden = on; $('#board').hidden = !on; $('#logout').hidden = !on; };
  const IST = { timeZone: 'Asia/Kolkata' };
  const dayKey = d => new Date(d).toLocaleDateString('en-CA', IST);           // 2026-12-29
  const dayName = d => new Date(d).toLocaleDateString('en-IN', { ...IST, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const timeOf = d => new Date(d).toLocaleTimeString('en-IN', { ...IST, hour: 'numeric', minute: '2-digit' });
  const daysAgo = n => dayKey(Date.now() - n * 864e5);
  const tally = list => {
    const done = list.filter(o => o.status === 'done'), off = list.filter(o => o.status === 'cancelled').length;
    return `${list.length} ${list.length === 1 ? 'order' : 'orders'}, ${done.length} completed worth ${rs(done.reduce((n, o) => n + (o.total || 0), 0))}${off ? `, ${off} cancelled` : ''}`;
  };
  const DO = { confirmed: 'Confirm order', preparing: 'Start preparing', ready: 'Mark', done: 'Mark' };

  const message = o => `Hello ${o.name}, your order ${o.id}: ${stepName(o.status, o.mode)}.${o.total != null ? ` Total ${rs(o.total)}.` : ''} Track it here: ${location.origin}/track?id=${o.id}`;
  const card = o => {
    const next = STEPS[STEPS.indexOf(o.status) + 1], open = !['done', 'cancelled'].includes(o.status);
    const act = next && (DO[next] === 'Mark' ? 'Mark ' + stepName(next, o.mode).toLowerCase() : DO[next]);
    return `<article class="ticket" data-id="${o.id}" data-edited="${o.edited}">
      <header><h2 class="orderid">${o.id}</h2><b class="now">${stepName(o.status, o.mode)}</b></header>
      <p class="hint">${o.mode}, ${when(o.created)}${o.pickup ? `, pickup at ${esc(o.pickup)}` : ''}</p>
      <ul class="lines lines--two">${o.items.map(l => `<li><span class="name">${l.qty} x ${esc(l.name)}</span><span class="price">${l.price == null ? 'No price' : rs(l.price * l.qty)}</span></li>`).join('')}</ul>
      <p><b>${esc(o.name)}</b>, <a href="tel:+91${o.phone}">${o.phone}</a>${o.address ? `<br>${esc(o.address)}` : ''}${o.note ? `<br>Note: ${esc(o.note)}` : ''}</p>
      ${open ? `<label class="amt">Final amount in rupees${o.total == null ? ` (listed dishes: ${rs(o.subtotal)})` : ''}<input type="number" min="0" step="1" inputmode="numeric" value="${o.total ?? ''}" /></label>` : `<p>Total: <b>${totalText(o)}</b></p>`}
      ${o.status === 'received' && o.mode === 'Delivery' && C.freeDeliveryFrom ? `<p class="hint">${o.subtotal >= C.freeDeliveryFrom ? 'Free delivery.' : `Below ${rs(C.freeDeliveryFrom)}. Add any delivery charge to the amount.`}</p>` : ''}
      ${o.pay ? `<p><b>${payName(o.pay, o.mode)}.</b>${!open ? '' : o.pay === 'later' ? ' Collect the money when you hand over the order.' : ' Check your UPI app for the payment.'}</p>` : ''}
      ${o.edited ? `<p><b>Changed by the customer</b> at ${timeOf(o.edited)}.${open ? ' Check the dishes and the amount.' : ''}</p>` : ''}
      <p class="error" hidden></p>
      <div class="actions">${open && next ? `<button class="btn btn--main" type="button" data-to="${next}">${act}</button>` : ''}
        <a class="btn btn--line" href="${waLink(message(o), '91' + o.phone)}" target="_blank" rel="noopener">Message customer</a></div>
      <label class="fix">Change status<select>${[...STEPS, 'cancelled'].map(s => `<option value="${s}"${s === o.status ? ' selected' : ''}>${stepName(s, o.mode)}</option>`).join('')}</select></label>
    </article>`;
  };
  function draw() {
    let html;
    if (show === 'active') html = `<div class="tickets">${orders.map(card).join('')}</div>`;
    else {
      const days = new Map();
      for (const o of orders) { const k = dayKey(o.created); days.set(k, [...(days.get(k) || []), o]); }
      html = [...days.values()].map(list => `<section class="day"><h2>${dayName(list[0].created)}</h2><p class="hint">${tally(list)}</p>${list.map(o =>
        `<details data-row="${o.id}"><summary><span>${timeOf(o.created)}</span><b>${o.id}</b><span>${esc(o.name)}</span><span>${o.mode}</span><span>${stepName(o.status, o.mode)}</span><b class="price">${o.total == null ? 'No total' : rs(o.total)}</b></summary>${card(o)}</details>`).join('')}</section>`).join('');
    }
    if (html !== last) {
      const open = $$('#tickets details[open]').map(d => d.dataset.row);
      last = html; $('#tickets').innerHTML = html;
      open.forEach(id => { const d = $(`[data-row="${id}"]`); if (d) d.open = true; });
    }
    $('#dates').hidden = show !== 'dates';
    $('#sum').hidden = show !== 'dates' || !orders.length; $('#sum').textContent = tally(orders);
    $('#none').hidden = orders.length > 0;
    $('#none').textContent = show === 'active' ? 'No active orders right now. New ones appear by themselves.' : 'No orders on these dates.';
    if (show !== 'active') { document.title = 'Admin | The Sarkar Cafe & Kitchen'; return; }
    const fresh = orders.filter(o => o.status === 'received').length;
    document.title = (fresh ? `(${fresh} new) ` : '') + 'Admin | The Sarkar Cafe & Kitchen';
  }
  function drawVisits(v) {
    const num = n => n.toLocaleString('en-IN'), row = d => `<tr><th scope="row">${new Date(d.day + 'T12:00:00+05:30').toLocaleDateString('en-IN', { ...IST, weekday: 'short', day: 'numeric', month: 'short' })}</th><td>${num(d.visitors)}</td><td>${num(d.views)}</td><td>${num(d.orders)}</td></tr>`;
    $('#visits').innerHTML = `<dl class="facts"><div><dt>Visitors today</dt><dd>${num(v.today)}</dd></div><div><dt>Last 7 days</dt><dd>${num(v.week)}</dd></div><div><dt>Last 30 days</dt><dd>${num(v.month)}</dd></div></dl>
      <table class="visits"><thead><tr><th scope="col">Day</th><th scope="col">Visitors</th><th scope="col">Page views</th><th scope="col">Orders</th></tr></thead><tbody>${v.days.map(row).join('')}</tbody></table>
      <p class="hint">A visitor is one browser on one phone or computer. Someone who comes back is counted once in each total. Devices that have signed in here are not counted. Cancelled orders are left out.</p>`;
  }
  /* Menu tab: one switch per dish */
  const { sections, offers } = window.SARKAR_BUILD();
  const groups = [...(offers.length ? [{ name: 'New Year offers', items: offers.map(o => ({ id: o.item, name: o.title })) }] : []), ...sections];
  $('#stockList').innerHTML = groups.map(g => `<section class="stock"><h2>${g.name}</h2>${g.items.map(i => `<label class="stock__row" data-name="${esc(i.name.toLowerCase())}"><span>${esc(i.name)}</span><b></b><input type="checkbox" role="switch" value="${i.id}" aria-label="${esc(i.name)} in stock" /></label>`).join('')}</section>`).join('');
  function drawStock(out) {
    let n = 0;
    $$('#stockList input').forEach(c => { const off = out.includes(c.value); n += off; c.checked = !off; c.previousElementSibling.textContent = off ? 'Out of stock' : 'In stock'; c.parentElement.classList.toggle('is-out', off); });
    $('#outCount').textContent = n ? `${n} ${n === 1 ? 'dish is' : 'dishes are'} out of stock` : 'Everything is in stock';
  }
  $('#stockList').addEventListener('change', async e => {
    const c = e.target; c.disabled = true;
    try { drawStock((await api('/admin/stock', 'POST', { item: c.value, out: !c.checked })).out); error(''); }
    catch (err) { c.checked = !c.checked; error(err.message); if (err.status === 401) load(); }
    c.disabled = false; c.focus();
  });
  $('#findDish').addEventListener('input', () => {
    const words = $('#findDish').value.toLowerCase().split(/\s+/).filter(Boolean);
    $$('.stock').forEach(s => { const rows = $$('.stock__row', s); rows.forEach(r => { r.hidden = !words.every(w => r.dataset.name.includes(w)); }); s.hidden = rows.every(r => r.hidden); });
  });

  async function load() {
    clearTimeout(timer);
    $('#stock').hidden = show !== 'menu';
    const visits = show === 'visits';
    $('#visits').hidden = !visits; $('#tickets').hidden = visits || show === 'menu';
    if (show === 'menu') {
      ['#dates', '#sum', '#none'].forEach(s => { $(s).hidden = true; });
      try { const s = await api('/admin/stock'); if (show === 'menu') { drawStock(s.out); error(''); } }
      catch (e) { if (e.status === 401) return signedIn(false); error(e.message); }
      return;
    }
    if (visits) {
      ['#dates', '#sum', '#none'].forEach(s => { $(s).hidden = true; });
      try { const v = await api('/admin/visits'); if (show !== 'visits') return; drawVisits(v); error(''); }
      catch (e) { if (e.status === 401) return signedIn(false); error(e.message); }
      timer = setTimeout(load, 30000); return;
    }
    const query = () => show === 'dates' ? `?from=${$('#from').value}&to=${$('#to').value}` : '', asked = query();
    try {
      const got = await api('/admin/orders' + asked);
      if (asked !== query() || show === 'visits' || show === 'menu') return;
      signedIn(true); try { localStorage.setItem('sarkar-staff', '1'); } catch { /* private mode */ } error('');
      // do not redraw under someone who is typing an amount or choosing a status
      if (!document.activeElement?.closest('#tickets input, #tickets select')) { orders = got; draw(); }
    } catch (e) {
      if (e.status === 401) { signedIn(false); orders = []; last = ''; $('#tickets').textContent = ''; return; }
      error(e.message);
    }
    timer = setTimeout(load, 10000);
  }
  async function move(box, status) {
    const amt = $('.amt input', box), msg = $('.error', box), data = { status, edited: box.dataset.edited };
    if (amt?.value) data.total = Number(amt.value);
    $$('button, select', box).forEach(b => b.disabled = true);
    try { await api('/admin/orders/' + box.dataset.id, 'PATCH', data); document.activeElement?.blur(); last = ''; await load(); }
    catch (e) {
      if (e.status === 401) return load();
      msg.textContent = e.message; msg.hidden = false;
      $$('button, select', box).forEach(b => b.disabled = false);
      $('select', box).value = orders.find(o => o.id === box.dataset.id).status;
    }
  }
  $('#tickets').addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (b) move(b.closest('.ticket'), b.dataset.to); });
  $('#tickets').addEventListener('change', e => { if (e.target.matches('select')) move(e.target.closest('.ticket'), e.target.value); });
  $('#show').addEventListener('click', e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    show = b.dataset.v; $$('#show button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#dates').hidden = show !== 'dates'; load();
  });
  $('#from').value = $('#to').value = daysAgo(0);
  $('#dates').addEventListener('change', () => { if ($('#from').value && $('#to').value) load(); });
  $('#dates').addEventListener('click', e => {
    const b = e.target.closest('[data-days]'); if (!b) return;
    const [a, z] = b.dataset.days.split(',').map(Number);
    $('#from').value = daysAgo(a); $('#to').value = daysAgo(z); load();
  });
  $('#login').addEventListener('submit', async e => {
    e.preventDefault();
    try { await api('/admin/login', 'POST', { password: $('#pw').value }); $('#pw').value = ''; load(); } catch (err) { error(err.message); }
  });
  $('#logout').addEventListener('click', async () => { try { await api('/admin/logout', 'POST'); } catch { /* load() shows the state */ } load(); });
  load();
})();
