(() => {
  const TYPES = { veg: 'Veg', egg: 'Egg', nonveg: 'Non-veg' };
  const { sections, offers, all } = window.SARKAR_BUILD();
  const byId = new Map(all.map(i => [i.id, i]));
  const mark = t => `<i class="mark ${t}" role="img" aria-label="${TYPES[t]}"></i>`;

  const openWa = text => { if (!window.open(waLink(text), '_blank')) location.href = waLink(text); };
  $('#chat').href = waLink('Hello, I have a question for The Sarkar Cafe & Kitchen.');

  // the dish named at the top of the page always shows its menu price
  const star = byId.get('biryani-chicken-dum-biryani');
  $('#star').hidden = !star?.price; if (star?.price) $('#starPrice').textContent = rs(star.price);

  /* ---------- cart state ---------- */
  const KEY = 'sarkar-cart';
  let cart = {};
  try {
    for (const [id, q] of Object.entries(JSON.parse(localStorage.getItem(KEY)) || {}))
      if (byId.has(id) && Number.isInteger(q) && q > 0) cart[id] = q;
  } catch { /* no saved cart */ }
  let coupon = '';   // the code the customer applied
  const summary = () => {
    const lines = [...byId.values()].filter(i => cart[i.id]).map(i => ({ ...i, qty: cart[i.id] }));
    const subtotal = lines.reduce((n, l) => n + (l.price || 0) * l.qty, 0), unpriced = lines.some(l => l.price == null);
    const c = window.SARKAR_COUPON(coupon, lines);
    return { lines, count: lines.reduce((n, l) => n + l.qty, 0), subtotal, unpriced, coupon: c.code, discount: c.off, couponError: c.error, couponPacks: c.packs, total: unpriced ? null : subtotal - c.off };
  };
  // Set while the customer changes an order they have placed: its ID. Kept over a page refresh, like the cart.
  const EDIT = 'sarkar-editing';
  let editing = '', last = null;
  try { editing = localStorage.getItem(EDIT) || ''; } catch { /* private mode */ }
  if (!savedKeys()[editing]) editing = '';
  const setEditing = id => { editing = id; try { if (id) localStorage.setItem(EDIT, id); else localStorage.removeItem(EDIT); } catch { /* private mode */ } };
  const cartTitle = () => editing ? 'Change your order' : 'Your cart';
  // One key per version of the order, so a retry on a bad connection cannot place it twice.
  let key; const newKey = () => { key = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(36)).join('-'); };

  let out = new Set();   // dishes the cafe has marked out of stock
  const controls = i => out.has(i.item) ? '<span class="out">Out of stock</span>' : cart[i.id]
    ? `<div class="qty" role="group" aria-label="${i.name} quantity"><button type="button" data-id="${i.id}" data-d="-1" aria-label="One less ${i.name}">−</button><b>${cart[i.id]}</b><button type="button" data-id="${i.id}" data-d="1" aria-label="One more ${i.name}">+</button></div>`
    : `<button type="button" class="btn btn--line add" data-id="${i.id}" data-d="1" aria-label="Add ${i.name}">Add</button>`;

  function change(id, d, scope) {
    const next = Math.min(200, Math.max(0, (cart[id] || 0) + d));
    $('#placed').hidden = true;
    if (next) cart[id] = next; else delete cart[id];
    render();
    // the buttons were redrawn: keep keyboard focus where the person was
    const again = $(`[data-id="${id}"][data-d="${d}"]`, scope) || $(`[data-id="${id}"]`, scope);
    (again || (scope.id === 'cart' && $('#closeCart')))?.focus({ preventScroll: true });
    $('#live').textContent = `${byId.get(id).name}: ${next} in cart`;
  }

  /* ---------- menu ---------- */
  $('#list').innerHTML = sections.map(s => `<section class="sec" id="${s.id}"><h3>${s.name}</h3><ul>${s.items.map(i =>
    `<li data-item="${i.id}">${mark(i.type)}<span class="name">${i.name}</span><div class="sizes">${i.sizes.map(z =>
      `<div class="size"><span>${z.size} <b class="price">${z.price == null ? 'Ask price' : rs(z.price)}</b></span><span class="ctl" data-ctl="${z.id}"></span></div>`).join('')}</div></li>`).join('')}</ul></section>`).join('');

  /* ---------- New Year offers ---------- */
  $$('[data-offers]').forEach(e => { e.hidden = !offers.length; });
  $('#offerList').innerHTML = offers.map(o => `<li${o.contents ? ' class="pack"' : ''}><img src="images/offers/${o.photo}.webp" alt="" loading="lazy" />
    <div class="offer"><h3>${o.title}</h3><p>${mark(o.type)}${o.portion || TYPES[o.type]}</p>${o.contents ? `<p class="offer__in">${o.contents}</p>` : ''}<b class="price">${rs(o.price)}</b><span class="ctl" data-ctl="${o.id}"></span></div></li>`).join('');
  $('#jump').innerHTML = sections.map(s => `<a href="#${s.id}">${s.name}</a>`).join('');

  let filter = 'all';
  function applyFilter() {
    const words = $('#search').value.toLowerCase().split(/\s+/).filter(Boolean);
    let any = false;
    for (const s of sections) {
      let shown = false;
      for (const i of s.items) {
        const hay = (i.name + ' ' + s.name).toLowerCase();
        const ok = (filter === 'all' || i.type === filter) && words.every(w => hay.includes(w));
        $(`[data-item="${i.id}"]`).hidden = !ok; shown ||= ok;
      }
      $('#' + s.id).hidden = !shown; $(`#jump [href="#${s.id}"]`).hidden = !shown; any ||= shown;
    }
    $('#none').hidden = any;
  }
  $('#search').addEventListener('input', applyFilter);
  $('#filter').addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    filter = b.dataset.f; $$('#filter button').forEach(x => x.setAttribute('aria-pressed', x === b)); applyFilter();
  });

  const dlg = $('#cart'), form = $('#checkout');

  /* ---------- drawing the cart ---------- */
  function render() {
    try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch { /* private mode */ }
    const s = summary(); newKey();
    for (const i of byId.values()) { const c = $(`[data-ctl="${i.id}"]`); c.innerHTML = controls(i); c.closest('li').classList.toggle('is-out', out.has(i.item)); }
    $$('[data-count]').forEach(e => e.textContent = s.count);
    $('#cartbar').hidden = !s.count;
    document.body.classList.toggle('has-bar', s.count > 0);
    $('#barText').textContent = `${s.count} ${s.count === 1 ? 'item' : 'items'}, ${totalText(s)}`;
    $('#empty').hidden = s.count > 0 || !$('#placed').hidden; $('#checkout').hidden = !s.count;
    $('#editing').hidden = !editing || !$('#placed').hidden; $('#editId').textContent = editing;
    $('#clear').hidden = !!editing; $('#place').textContent = editing ? 'Update order' : 'Place order';
    $('#lines').innerHTML = s.lines.map(l => `<li><span class="name">${l.name}${out.has(l.item) ? '<br><span class="out">Out of stock</span>' : ''}</span>${out.has(l.item) ? `<button type="button" class="btn btn--line" data-id="${l.id}" data-d="-200" aria-label="Remove ${l.name}">Remove</button>` : controls(l)}<span class="price">${l.price == null ? 'Ask' : rs(l.price * l.qty)}</span></li>`).join('');
    $('#offLine').hidden = !s.discount; $('#offName').textContent = `Coupon ${s.coupon}, ${C.coupon?.percent}% off`; $('#off').textContent = '−' + rs(s.discount);
    $('#coupon').readOnly = !!coupon; $('#applyCoupon').textContent = coupon ? 'Remove' : 'Apply';
    couponNote(coupon ? s.couponError || `${s.coupon} applied${s.couponPacks ? ' to everything except party packs' : ''}. You save ${rs(s.discount)}.` : '', !!s.couponError);
    $('#total').textContent = totalText(s); $('#priceNote').hidden = !s.unpriced;
    $('#formError').hidden = true;
    const short = C.freeDeliveryFrom - s.subtotal;
    $('#freeNote').hidden = !C.freeDeliveryFrom;
    $('#freeNote').textContent = short > 0 ? `Add ${rs(short)} more for free delivery. Below ${rs(C.freeDeliveryFrom)}, we confirm the delivery charge on WhatsApp.` : 'You get free delivery on this order.';
    const pre = s.lines.some(l => l.offer);
    $('#forOffer').hidden = !pre; form.elements.day.required = pre;
  }
  /* ---------- coupon ---------- */
  function couponNote(m, bad) { const e = $('#couponNote'); e.textContent = m; e.hidden = !m; e.classList.toggle('error', !!bad); }
  function applyCoupon() {
    const typed = $('#coupon').value, c = window.SARKAR_COUPON(typed, summary().lines);
    if (!typed.trim()) { couponNote('Enter the coupon code.', true); return false; }
    if (c.error) { couponNote(c.error, true); return false; }
    coupon = c.code; $('#coupon').value = c.code; render(); return true;
  }
  const setCoupon = code => { coupon = code || ''; $('#coupon').value = coupon; };
  $('#applyCoupon').addEventListener('click', () => { if (coupon) { setCoupon(''); render(); $('#coupon').focus(); } else applyCoupon(); });
  $('#coupon').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!coupon) applyCoupon(); } });
  const live = C.coupon?.code && !window.SARKAR_COUPON(C.coupon.code, [{ price: Infinity, qty: 1 }]).error;
  $('#couponBox').hidden = !live;
  if (live) {
    const until = new Date(C.coupon.lastDay + 'T12:00:00+05:30').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });
    $('#couponHint').textContent = `Use ${C.coupon.code} for ${C.coupon.percent}% off orders above ${rs(C.coupon.above)}, up to ${until}. Party packs are not included.`;
    const text = `<span>New Year offer: ${C.coupon.percent}% off on orders above ${rs(C.coupon.above)}. Use code <b>${C.coupon.code}</b> at checkout. Valid up to ${until}. Not valid on party packs.</span>`;
    $('#ribbonText').innerHTML = text + text.replace('<span', '<span aria-hidden="true"').repeat(7);   // copies make the loop seamless
    $('#ribbon').hidden = false;
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-d]');
    if (b) change(b.dataset.id, +b.dataset.d, b.closest('#cart, #offers, #list'));
  });

  $$('[data-open-cart]').forEach(b => b.addEventListener('click', () => { if (summary().count || editing) { $('#placed').hidden = true; render(); } if ($('#placed').hidden) $('#cartTitle').textContent = cartTitle(); dlg.showModal(); }));
  $('#closeCart').addEventListener('click', () => dlg.close());
  const toMenu = () => { dlg.close(); $('#menu').scrollIntoView(); };   // the cart is kept
  $('#editItems').addEventListener('click', toMenu);
  // From the order placed screen, the same dishes go back in the cart and the order is changed, not placed twice.
  // Once the cafe has confirmed it, new dishes have to be a separate order.
  const canEdit = on => {
    $('#moreItems').textContent = on ? 'Back to menu to add more items' : 'Start a new order';
    $('#moreHint').textContent = on ? 'Your items stay in the cart. You can change this order until we confirm it.' : 'We have confirmed this order, so new items will be a separate order.';
    if (!on) last = null;
  };
  $('#moreItems').addEventListener('click', async e => {
    if (last) {
      const b = e.currentTarget, was = last; b.disabled = true;
      const o = await api('/orders/' + was.id).catch(() => null);   // offline: the server checks again on saving
      b.disabled = false;
      if (o && o.status !== 'received') return canEdit(false);
      if (o) form.elements.pay.value = o.pay;
      cart = { ...was.cart }; setCoupon(was.coupon); setEditing(was.id); $('#placed').hidden = true; render();
    }
    toMenu();
  });
  const stopEdit = () => {   // back to the order placed screen, unless the page was refreshed since
    setEditing(''); setCoupon(''); cart = {}; $('#placed').hidden = !last; render(); $('#cartTitle').textContent = last ? 'Order placed' : cartTitle();
  };
  $('#stopEdit').addEventListener('click', () => { stopEdit(); $('#closeCart').focus(); });
  if (editing) api('/orders/' + editing).then(o => {
    if (o.status !== 'received') return stopEdit();
    form.elements.mode.value = o.mode; form.elements.pay.value = o.pay || 'now'; form.elements.time.value = o.pickup; setCoupon(o.coupon); setMode(); render();
  }).catch(() => {});
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $('#clear').addEventListener('click', () => { cart = {}; render(); $('#closeCart').focus(); });

  function setMode() {
    const delivery = form.elements.mode.value === 'Delivery';
    $('#forDelivery').hidden = !delivery; $('#forTakeaway').hidden = delivery;
    form.elements.address.required = delivery; form.elements.time.required = !delivery;
    $('#payLater').textContent = payName('later', form.elements.mode.value);
    $('#formError').hidden = true;
  }
  $$('[name=mode]').forEach(r => r.addEventListener('change', setMode));

  form.addEventListener('input', newKey);

  const orderText = (o, f) => [
    `*${o.edited ? 'Updated ' + o.mode.toLowerCase() : o.mode} order${o.id ? ' ' + o.id : ''}*`, 'The Sarkar Cafe & Kitchen', '',
    ...o.items.map(l => `${l.qty} x ${l.name}: ${l.price == null ? 'price?' : rs(l.price * l.qty)}`), '',
    ...(o.discount ? [`Coupon ${o.coupon}: −${rs(o.discount)}`] : []), `*Total: ${totalText(o)}*`, `Name: ${f.name}`, `Mobile: ${f.phone}`, `Payment: ${payName(o.pay || f.pay, o.mode)}`,
    ...(o.mode === 'Delivery' && C.freeDeliveryFrom ? [`Delivery: ${o.subtotal >= C.freeDeliveryFrom ? 'free' : 'charge to be confirmed'}`] : []),
    o.mode === 'Delivery' ? `Address: ${f.address}` : `Pickup time: ${f.time}`,
    ...(f.note ? [`Note: ${f.note}`] : []),
    ...(o.id ? ['', `Track: ${location.origin}/track?id=${o.id}`] : [])
  ].join('\n');
  const fail = msg => { $('#errorText').textContent = msg; $('#formError').hidden = false; $('#formError').scrollIntoView({ block: 'nearest' }); };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!coupon && $('#coupon').value.trim() && !$('#couponBox').hidden && !applyCoupon()) return fail($('#couponNote').textContent + ' Correct the coupon code or clear it.');
    const s = summary(), f = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()])), btn = $('#place');
    if (f.day && !$('#forOffer').hidden) f.note = `Wanted on ${f.day.split('-').reverse().join('-')}. ${f.note}`.trim();
    if (btn.disabled) return;
    $('#waInstead').hidden = true;
    if (coupon && s.couponError) return fail(`${s.couponError} Add more dishes, or remove the code.`);
    const gone = s.lines.find(l => out.has(l.item));
    if (gone) return fail(`Sorry, ${gone.name} is out of stock. Remove it from your cart to continue.`);
    if (f.mode === 'Delivery' && !s.unpriced && s.subtotal < C.minOrder)
      return fail(`The minimum for delivery is ${rs(C.minOrder)}. Add ${rs(C.minOrder - s.subtotal)} more, or choose takeaway.`);
    const changing = editing;
    btn.disabled = true; btn.textContent = changing ? 'Updating your order' : 'Placing your order';
    try {
      const sent = changing ? savedKeys()[changing] : key, o = await api(changing ? `/orders/${changing}/change` : '/orders', 'POST', { ...f, coupon: s.coupon, key: sent, items: s.lines.map(l => ({ id: l.id, qty: l.qty, price: l.price })) });
      saveOrder(o.id); saveKey(o.id, sent);
      last = { id: o.id, cart: { ...cart }, coupon }; setCoupon(''); setEditing(''); canEdit(!!savedKeys()[o.id]);
      $('#placedId').textContent = o.id;
      const placedWa = o => { $('#placedWa').href = waLink(orderText(o, f)); };
      placedWa(o);
      $('#placedTrack').href = '/track?id=' + o.id; pay(o, placedWa);
      $('#placed').hidden = false; $('#cartTitle').textContent = changing ? 'Order updated' : 'Order placed';
      cart = {}; render(); dlg.scrollTop = 0; $('#placedWa').focus();
    } catch (err) {
      if (err.status === 0 || err.status === 409 || err.status >= 500) { $('#waInstead').href = waLink(orderText({ ...s, mode: f.mode, items: s.lines, id: changing, edited: changing }, f)); $('#waInstead').hidden = false; }
      if (err.status === 400) await loadStock();   // a dish may have just run out
      fail(err.message);
    }
    btn.disabled = false; btn.textContent = editing ? 'Update order' : 'Place order';
  });

  /* ---------- table and bulk enquiries ---------- */
  const now = new Date();
  $('#enquiry').elements.date.min = form.elements.day.min = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  $$('#enquiry [name=kind]').forEach(r => r.addEventListener('change', () => { $('#forBulk').hidden = $('#enquiry').elements.kind.value !== 'Bulk order'; }));
  $('#enquiry').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target.elements;
    const lines = [`*${f.kind.value}: The Sarkar Cafe & Kitchen*`, `Name: ${f.name.value.trim()}`,
      `Date: ${f.date.value.split('-').reverse().join('-')}`, `Time: ${f.time.value}`, `People: ${f.people.value}`];
    if (f.kind.value === 'Bulk order' && f.area.value.trim()) lines.push(`Delivery area: ${f.area.value.trim()}`);
    if (f.note.value.trim()) lines.push(`Note: ${f.note.value.trim()}`);
    openWa(lines.join('\n'));
  });

  /* ---------- small-screen links ---------- */
  const mb = $('#menuBtn'), toggle = on => { $('#nav').classList.toggle('open', on); mb.setAttribute('aria-expanded', on); };
  mb.addEventListener('click', () => toggle(mb.getAttribute('aria-expanded') !== 'true'));
  $('#nav').addEventListener('click', () => toggle(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });

  /* ---------- out of stock ---------- */
  async function loadStock() {
    try {
      const now = (await api('/stock')).out;
      if (now.length === out.size && now.every(i => out.has(i))) return;
      out = new Set(now); render();
    } catch { /* offline: the server checks again when the order is placed */ }
  }
  loadStock(); setInterval(() => { if (!document.hidden) loadStock(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadStock(); });

  /* ---------- closed now? Orders are still taken, with a notice. Indian time, whatever the phone is set to. ---------- */
  const clock = h => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`, pad = h => String(h).padStart(2, '0') + ':00';
  form.elements.time.min = pad(C.openHour); form.elements.time.max = pad(C.closeHour);   // the server checks this too
  $('#pickupHours').textContent = `, ${clock(C.openHour)} to ${clock(C.closeHour)}`;
  function closedNotice() {
    const hour = Math.floor((Date.now() / 36e5 + 5.5) % 24), closed = hour < C.openHour || hour >= C.closeHour;
    const opens = `${clock(C.openHour)}${hour >= C.closeHour ? ' tomorrow' : ''}`;
    const text = closed ? `We are closed now. We will confirm your order after ${opens}.` : '';
    $$('[data-closed]').forEach(e => { e.hidden = !closed; if (e.textContent !== text) e.textContent = text; });
  }
  setInterval(closedNotice, 30000);
  document.addEventListener('visibilitychange', closedNotice);

  setMode(); render(); closedNotice(); countVisit('home');
})();
