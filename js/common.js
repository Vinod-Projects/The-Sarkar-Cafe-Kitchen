/* Shared by the menu, tracking and kitchen pages. */
const C = window.SARKAR, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rs = n => '₹' + n.toLocaleString('en-IN');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const when = iso => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const waLink = (text, to = C.whatsapp) => `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
const totalText = o => o.total != null ? rs(o.total) : o.subtotal ? rs(o.subtotal) + ' + dishes to be priced' : 'To be confirmed';
const couponLine = o => o.discount ? `<li><span class="name">Coupon ${esc(o.coupon)}</span><span class="price">−${rs(o.discount)}</span></li>` : '';
const STEPS = ['received', 'confirmed', 'preparing', 'ready', 'done'];
const stepName = (s, mode) => ({ received: 'Order received', confirmed: 'Confirmed', preparing: 'Being prepared',
  ready: mode === 'Delivery' ? 'Out for delivery' : 'Ready for pickup', done: mode === 'Delivery' ? 'Delivered' : 'Picked up', cancelled: 'Cancelled' })[s];

async function api(path, method = 'GET', data) {
  let r, b;
  try {
    r = await fetch('/api' + path, { method, headers: data ? { 'Content-Type': 'application/json' } : {}, body: data && JSON.stringify(data) });
    b = await r.json();
  } catch { throw Object.assign(new Error('Could not reach the kitchen. Check your connection and try again.'), { status: 0 }); }
  if (!r.ok) throw Object.assign(new Error(b.error), { status: r.status });
  return b;
}

/* orders placed from this phone or computer, newest first */
const myOrders = () => { try { const v = JSON.parse(localStorage.getItem('sarkar-orders')); return Array.isArray(v) ? v.filter(x => /^(TSK_\d{4}_\d{3,4}|SK-\w{6})$/.test(x)) : []; } catch { return []; } };
const saveOrder = id => { try { localStorage.setItem('sarkar-orders', JSON.stringify([id, ...myOrders().filter(x => x !== id)].slice(0, 10))); } catch { /* private mode */ } };

const payName = (p, mode) => p === 'later' ? (mode === 'Delivery' ? 'Pay on delivery' : 'Pay at pickup') : 'Pay now by UPI';

/* Pay by UPI, on the order placed screen and the tracking page. Shown from the moment an order is placed,
   if config.js has a UPI ID and every dish has a price. Hidden once the order is completed or cancelled.
   Orders to be paid on delivery or at pickup show that instead. The phone that placed the order can switch between the two; the choice is saved. */
let payLink = '';
function pay(o, changed) {
  const key = savedKeys()[o.id];
  const choose = (to, focus) => async e => {
    const b = e.currentTarget; b.disabled = true; $('#payError').hidden = true;
    try { const n = await api(`/orders/${o.id}/pay`, 'POST', { pay: to, key }); pay(n, changed); changed?.(n); $(focus).focus(); }
    catch (err) { $('#payError').textContent = err.message; $('#payError').hidden = false; }
    b.disabled = false;
  };
  const open = !['done', 'cancelled'].includes(o.status), later = open && o.pay === 'later', upi = !!C.upiId && o.total > 0 && open;
  const show = upi && !later, plus = o.status === 'received' && o.mode === 'Delivery' && o.subtotal < C.freeDeliveryFrom;
  $('#later').hidden = !later;
  if (later) {
    $('#laterTitle').textContent = payName('later', o.mode);
    $('#laterText').textContent = (o.total > 0 ? `Pay ${rs(o.total)}${plus ? ' plus the delivery charge' : ''}` : 'Pay') + (o.mode === 'Delivery' ? ' at your door, in cash or by UPI.' : ' when you collect your order, in cash or by UPI.');
    $('#payNow').hidden = !upi || !key; $('#payNow').onclick = choose('now', '#payDoor');
  }
  $('#upi').hidden = !show; if (!show) return;
  $('#payDoor').hidden = !key; $('#payDoor').textContent = payName('later', o.mode) + ' instead'; $('#payDoor').onclick = choose('later', '#payNow');
  const due = o.subtotal - (o.discount || 0), extra = o.total - due, early = o.status === 'received';
  $('#payNote').textContent = o.edited ? `You changed this order. If you already paid, send only the difference. Paid too much? Ask us on WhatsApp.${plus ? ' This does not include delivery.' : ''}`
    : plus ? 'This does not include delivery. We will tell you the delivery charge on WhatsApp.'
    : !early && extra > 0 && o.subtotal > 0 ? `The total is now ${rs(o.total)}. If you already paid ${rs(due)}, send only ${rs(extra)} more to the UPI ID below.`
    : 'Already paid? You do not need to pay again.';
  const link = `upi://pay?pa=${C.upiId}${C.upiName ? `&pn=${encodeURIComponent(C.upiName)}` : ''}&am=${o.total}&cu=INR&tn=${encodeURIComponent('Order ' + o.id)}`;
  if (link === payLink) return; payLink = link;
  $('#upiAmt').textContent = rs(o.total); $('#upiLink').href = link; $('#qr').textContent = '';
  const qr = () => { const q = window.qrcode(0, 'M'); q.addData(payLink); q.make(); $('#qr').innerHTML = q.createSvgTag({ cellSize: 5, margin: 20, scalable: true, alt: 'UPI payment QR code' }); };
  if (window.qrcode) return qr();
  const s = document.createElement('script'); s.src = '/js/vendor/qrcode.js'; s.onload = qr; document.head.append(s);
}
$('#copyUpi')?.addEventListener('click', async e => {
  try { await navigator.clipboard.writeText(C.upiId); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Copy failed, use the ID above'; }
});

/* each order's random key stays on the device that placed it, and lets that device change how to pay */
const savedKeys = () => { try { return JSON.parse(localStorage.getItem('sarkar-keys')) || {}; } catch { return {}; } };
const saveKey = (id, key) => { try { const keep = myOrders(); localStorage.setItem('sarkar-keys', JSON.stringify(Object.fromEntries(Object.entries({ ...savedKeys(), [id]: key }).filter(([k]) => keep.includes(k))))); } catch { /* private mode */ } };

/* show the free delivery line wherever it is mentioned */
$$('[data-free]').forEach(e => { e.hidden = !C.freeDeliveryFrom; e.textContent = `Free delivery within ${C.deliveryKm} km on orders of ${rs(C.freeDeliveryFrom)} or more.`; });

/* fill in business details from config.js */
$$('[data-show]').forEach(e => { const v = C[e.dataset.show]; e.textContent = v || ''; e.hidden = !v; });
$$('[data-need]').forEach(e => { e.hidden = !C[e.dataset.need]; });
$$('[data-href]').forEach(e => { const v = C[e.dataset.href]; if (v) { e.href = v; e.hidden = false; } });
$$('[data-tel]').forEach(e => { if (C.phone) { e.href = 'tel:+' + C.phone; e.hidden = false; if ('telLabel' in e.dataset) e.textContent = C.phoneLabel; } });

/* Count this visit, except on devices that have signed in to the admin panel. The ID is random and says nothing about the person. */
function countVisit(page) {
  let visitor = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('');
  try {
    if (localStorage.getItem('sarkar-staff')) return;
    visitor = localStorage.getItem('sarkar-visitor') || visitor; localStorage.setItem('sarkar-visitor', visitor);
  } catch { /* private mode: counted as a new visitor */ }
  api('/visit', 'POST', { page, visitor }).catch(() => {});
}
