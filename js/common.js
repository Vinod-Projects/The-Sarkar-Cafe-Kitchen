/* Shared by the menu, tracking and kitchen pages. */
const C = window.SARKAR, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rs = n => '₹' + n.toLocaleString('en-IN');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const when = iso => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const waLink = (text, to = C.whatsapp) => `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
const totalText = o => o.total != null ? rs(o.total) : o.subtotal ? rs(o.subtotal) + ' + dishes to be priced' : 'To be confirmed';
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

/* show the free delivery line wherever it is mentioned */
$$('[data-free]').forEach(e => { e.hidden = !C.freeDeliveryFrom; e.textContent = `Free delivery within ${C.deliveryKm} km on orders of ${rs(C.freeDeliveryFrom)} or more.`; });

/* fill in business details from config.js */
$$('[data-show]').forEach(e => { const v = C[e.dataset.show]; e.textContent = v || ''; e.hidden = !v; });
$$('[data-need]').forEach(e => { e.hidden = !C[e.dataset.need]; });
$$('[data-href]').forEach(e => { const v = C[e.dataset.href]; if (v) { e.href = v; e.hidden = false; } });
$$('[data-tel]').forEach(e => { if (C.phone) { e.href = 'tel:+' + C.phone; e.hidden = false; if ('telLabel' in e.dataset) e.textContent = C.phoneLabel; } });
