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
      <ul class="lines lines--two">${o.items.map(l => `<li><span class="name">${l.qty} x ${esc(l.name)}</span><span class="price">${l.price == null ? 'No price' : rs(l.price * l.qty)}</span></li>`).join('')}${couponLine(o)}</ul>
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
  let rows = [], out = [], editing = null;
  const priceText = r => r.single == null ? 'No price' : r.full == null ? rs(r.single) : `${rs(r.single)} / ${rs(r.full)}`;
  const stockRow = r => `<div class="stock__row" data-name="${esc(r.name.toLowerCase())}"><div><span>${esc(r.name)}</span><small>${priceText(r)}${r.removed ? '' : ', '}<b></b></small></div>${r.removed
    ? `<button class="btn btn--line" type="button" data-back="${r.item}" aria-label="Put back ${esc(r.name)}">Put back</button>`
    : `<button class="btn btn--line" type="button" data-edit="${r.item}" aria-label="Edit ${esc(r.name)}">Edit</button><input type="checkbox" role="switch" value="${r.item}" aria-label="${esc(r.name)} in stock" />`}</div>`;
  function drawMenu(v) {
    if (v.edits) window.SARKAR_EDITS = v.edits;
    rows = window.SARKAR_BUILD().rows; out = v.out;
    const live = rows.filter(r => !r.removed), group = (name, list) => list.length ? `<section class="stock"><h2>${name}</h2>${list.map(stockRow).join('')}</section>` : '';
    $('#stockList').innerHTML = group('New Year offers', live.filter(r => r.section === 'offers')) + window.SARKAR_MENU.map(s => group(s.name, live.filter(r => r.section === s.id))).join('') + group('Removed dishes', rows.filter(r => r.removed));
    drawStock(out); findDish();
  }
  function drawStock(out) {
    let n = 0;
    $$('#stockList input').forEach(c => { const off = out.includes(c.value); n += off; c.checked = !off; $('b', c.parentElement).textContent = off ? 'Out of stock' : 'In stock'; c.parentElement.classList.toggle('is-out', off); });
    $('#outCount').textContent = n ? `${n} ${n === 1 ? 'dish is' : 'dishes are'} out of stock` : 'Everything is in stock';
  }
  $('#stockList').addEventListener('change', async e => {
    const c = e.target; c.disabled = true;
    try { drawStock((await api('/admin/stock', 'POST', { item: c.value, out: !c.checked })).out); error(''); }
    catch (err) { c.checked = !c.checked; error(err.message); if (err.status === 401) load(); }
    c.disabled = false; c.focus();
  });
  function findDish() {
    const words = $('#findDish').value.toLowerCase().split(/\s+/).filter(Boolean);
    $$('.stock').forEach(s => { const rows = $$('.stock__row', s); rows.forEach(r => { r.hidden = !words.every(w => r.dataset.name.includes(w)); }); s.hidden = rows.every(r => r.hidden); });
  }
  $('#findDish').addEventListener('input', findDish);

  /* Add a dish, change a price or name, remove a dish or put it back */
  const dish = $('#dish'), df = $('#dishForm'), dishError = m => { $('#dishError').textContent = m || ''; $('#dishError').hidden = !m; };
  df.elements.section.innerHTML = window.SARKAR_MENU.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
  function openDish(r) {
    editing = r; df.reset(); dishError('');
    const offer = r?.section === 'offers';
    $('#dishTitle').textContent = r ? r.name : 'Add a new dish';
    $('#forSection').hidden = !!r; ['#forName', '#forType', '#forFull'].forEach(s => { $(s).hidden = offer; });
    $('#singleLabel').textContent = offer ? 'Offer price in rupees' : 'Price in rupees (single, if it has two sizes)';
    $('#removeDish').hidden = !r; $('#saveDish').textContent = r ? 'Save' : 'Add to the menu';
    if (r) { df.elements.name.value = r.name; df.elements.type.value = r.type; df.elements.single.value = r.single ?? ''; df.elements.full.value = r.full ?? ''; }
    dish.showModal();
  }
  async function saveDish(d, focus) {
    const btns = $$('button', df); btns.forEach(b => { b.disabled = true; });
    try { drawMenu(await api('/admin/dish', 'POST', d)); dish.close(); error(''); $(focus)?.focus(); }
    catch (err) { if (dish.open) dishError(err.message); else error(err.message); if (err.status === 401) { dish.close(); load(); } }
    btns.forEach(b => { b.disabled = false; });
  }
  df.addEventListener('submit', e => {
    e.preventDefault(); const f = df.elements;
    saveDish({ item: editing?.item, section: f.section.value, name: f.name.value, type: f.type.value, single: Number(f.single.value), full: f.full.value ? Number(f.full.value) : null }, editing ? `[data-edit="${editing.item}"]` : '#addDish');
  });
  const whole = (r, removed) => ({ item: r.item, name: r.name, type: r.type, single: r.single, full: r.full, removed });
  $('#removeDish').addEventListener('click', () => { if (confirm(`Remove ${editing.name} from the menu? You can put it back later from Removed dishes.`)) saveDish(whole(editing, true), '#findDish'); });
  $('#addDish').addEventListener('click', () => openDish(null));
  $('#closeDish').addEventListener('click', () => dish.close());
  $('#stockList').addEventListener('click', e => {
    const b = e.target.closest('[data-edit],[data-back]'); if (!b) return;
    const r = rows.find(r => r.item === (b.dataset.edit || b.dataset.back));
    if (b.dataset.edit) openDish(r); else saveDish(whole(r, false), `[data-edit="${r.item}"]`);
  });

  async function load() {
    clearTimeout(timer);
    $('#stock').hidden = show !== 'menu';
    const visits = show === 'visits';
    $('#visits').hidden = !visits; $('#tickets').hidden = visits || show === 'menu';
    if (show === 'menu') {
      ['#dates', '#sum', '#none'].forEach(s => { $(s).hidden = true; });
      try { const s = await api('/admin/stock'); if (show === 'menu') { drawMenu(s); error(''); } }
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
