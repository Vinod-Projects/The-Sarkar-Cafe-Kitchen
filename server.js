'use strict';
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const ROOT = __dirname, PORT = Number(process.env.PORT) || 3000, PROXY = process.env.BEHIND_PROXY === '1';
const PASSWORD = process.env.ADMIN_PASSWORD || '';
if (PASSWORD.length < 10) { console.error('Set ADMIN_PASSWORD (at least 10 characters) in .env. See .env.example.'); process.exit(1); }

/* The menu and settings are the same files the browser uses, so prices live in one place. */
const box = { window: {} };
for (const f of ['config.js', 'menu.js']) vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), box);
const CONFIG = box.window.SARKAR;
const dishes = () => new Map(box.window.SARKAR_BUILD().all.map(i => [i.id, i]));   // built per order, so ended offers drop out

const DATA = process.env.DATA_DIR || path.join(ROOT, 'data');
fs.mkdirSync(DATA, { recursive: true });
const db = new DatabaseSync(path.join(DATA, 'orders.db'));
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, client_key TEXT UNIQUE NOT NULL, created TEXT NOT NULL, mode TEXT NOT NULL, status TEXT NOT NULL, times TEXT NOT NULL,
  items TEXT NOT NULL, subtotal INTEGER NOT NULL, total INTEGER,
  name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL, pickup TEXT NOT NULL, note TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS orders_created ON orders (created);
CREATE TABLE IF NOT EXISTS out_of_stock (item TEXT PRIMARY KEY, since TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS menu_edits (item TEXT PRIMARY KEY, section TEXT NOT NULL, name TEXT NOT NULL, type TEXT NOT NULL,
  single INTEGER NOT NULL, full INTEGER, added INTEGER NOT NULL, removed INTEGER NOT NULL, changed TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS visits (day TEXT, visitor TEXT, page TEXT, views INTEGER NOT NULL, PRIMARY KEY (day, visitor, page)) WITHOUT ROWID;`);
// pay: 'now' = by UPI, 'later' = on delivery or at pickup. Added after the first orders, which have ''.
if (!db.prepare('PRAGMA table_info(orders)').all().some(c => c.name === 'pay')) db.exec("ALTER TABLE orders ADD COLUMN pay TEXT NOT NULL DEFAULT ''");
// edited: when the customer last changed the order, '' = never
if (!db.prepare('PRAGMA table_info(orders)').all().some(c => c.name === 'edited')) db.exec("ALTER TABLE orders ADD COLUMN edited TEXT NOT NULL DEFAULT ''");
// subtotal is before the coupon; total = subtotal - discount until the admin sets the final amount
if (!db.prepare('PRAGMA table_info(orders)').all().some(c => c.name === 'coupon')) db.exec("ALTER TABLE orders ADD COLUMN coupon TEXT NOT NULL DEFAULT ''; ALTER TABLE orders ADD COLUMN discount INTEGER NOT NULL DEFAULT 0");
const q = {
  add: db.prepare('INSERT INTO orders (id,client_key,created,mode,status,times,items,subtotal,total,name,phone,address,pickup,note,pay,coupon,discount) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'),
  get: db.prepare('SELECT * FROM orders WHERE id=?'),
  byKey: db.prepare('SELECT * FROM orders WHERE client_key=?'),
  active: db.prepare("SELECT * FROM orders WHERE status NOT IN ('done','cancelled') ORDER BY created"),
  between: db.prepare('SELECT * FROM orders WHERE created>=? AND created<? ORDER BY created DESC'),
  lastNo: db.prepare("SELECT MAX(CAST(substr(id,10) AS INTEGER)) n FROM orders WHERE id GLOB ? AND id NOT GLOB 'TSK_*_*_*'"),
  retire: db.prepare("UPDATE orders SET id=id||'_'||strftime('%Y',created,'+330 minutes') WHERE id GLOB ? AND id NOT GLOB 'TSK_*_*_*' AND created<?"),
  change: db.prepare('UPDATE orders SET mode=?, items=?, subtotal=?, total=?, name=?, phone=?, address=?, pickup=?, note=?, pay=?, coupon=?, discount=?, edited=? WHERE id=?'),
  edits: db.prepare('SELECT item, section, name, type, single, full, added, removed FROM menu_edits ORDER BY rowid'),
  saveDish: db.prepare(`INSERT INTO menu_edits VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT (item) DO UPDATE SET
    name=excluded.name, type=excluded.type, single=excluded.single, full=excluded.full, removed=excluded.removed, changed=excluded.changed`),
  outList: db.prepare('SELECT item FROM out_of_stock'),
  outAdd: db.prepare('INSERT OR IGNORE INTO out_of_stock VALUES (?,?)'),
  outRemove: db.prepare('DELETE FROM out_of_stock WHERE item=?'),
  visit: db.prepare('INSERT INTO visits VALUES (?,?,?,1) ON CONFLICT DO UPDATE SET views=views+1'),
  visitors: db.prepare('SELECT COUNT(DISTINCT visitor) n FROM visits WHERE day>=?'),
  visitDays: db.prepare('SELECT day, COUNT(DISTINCT visitor) visitors, SUM(views) views FROM visits WHERE day>=? GROUP BY day'),
  orderDays: db.prepare("SELECT date(created,'+330 minutes') day, COUNT(*) orders FROM orders WHERE created>=? AND status<>'cancelled' GROUP BY 1"),
  setPay: db.prepare('UPDATE orders SET pay=? WHERE id=?'),
  set: db.prepare('UPDATE orders SET status=?, times=?, total=? WHERE id=?')
};
const STATUSES = ['received', 'confirmed', 'preparing', 'ready', 'done'];

class Bad extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const text = (v, max, label, required) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (required && !s) throw new Bad(400, `Please add ${label}.`);
  if (s.length > max) throw new Bad(400, `Please shorten ${label}.`);
  return s;
};
/* TSK_2912_001: day, month, then that day's order number, in Indian time.
   The ID has no year, so last year's order with the same ID is first renamed to TSK_2912_001_2026. */
function newId(now) {
  const ist = new Date(Date.parse(now) + 198e5).toISOString(), prefix = `TSK_${ist.slice(8, 10)}${ist.slice(5, 7)}_`;
  q.retire.run(prefix + '*', new Date(ist.slice(0, 10) + 'T00:00:00+05:30').toISOString());
  return prefix + String((q.lastNo.get(prefix + '*').n || 0) + 1).padStart(3, '0');
}

/* What a customer can see with the order ID: no name, phone or address. */
const forCustomer = o => ({ id: o.id, created: o.created, mode: o.mode, status: o.status, times: JSON.parse(o.times), items: JSON.parse(o.items), subtotal: o.subtotal, total: o.total, pickup: o.pickup, pay: o.pay, edited: o.edited, coupon: o.coupon, discount: o.discount });
const forAdmin = o => ({ ...forCustomer(o), name: o.name, phone: o.phone, address: o.address, note: o.note });

const clock = h => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
function pickupTime(v) {
  const t = text(v, 20, 'a pickup time', true), m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(t), at = m && +m[1] + m[2] / 60;
  if (!m || at < CONFIG.openHour || at > CONFIG.closeHour) throw new Bad(400, `Choose a pickup time between ${clock(CONFIG.openHour)} and ${clock(CONFIG.closeHour)}.`);
  return t;
}

/* Dishes the admin has switched off. One switch covers both sizes of a dish. */
const outOfStock = () => q.outList.all().map(r => r.item);
function setStock(b) {
  if (typeof b.out !== 'boolean' || ![...dishes().values()].some(d => d.item === b.item)) throw new Bad(400, 'That dish is not on the menu. Reload the page.');
  if (b.out) q.outAdd.run(b.item, new Date().toISOString()); else q.outRemove.run(b.item);
  return { out: outOfStock() };
}

/* Prices, new dishes and removed dishes from the admin panel. Kept in the database and laid over js/menu.js. */
const loadEdits = () => { box.window.SARKAR_EDITS = q.edits.all().map(r => ({ ...r })); };
loadEdits();
function saveDish(b) {
  const rows = box.window.SARKAR_BUILD().rows, old = b.item == null ? null : rows.find(r => r.item === b.item);
  if (b.item != null && !old) throw new Bad(400, 'That dish is not on the menu. Reload the page.');
  const offer = old?.section === 'offers', section = old ? old.section : b.section;
  if (!old && !box.window.SARKAR_MENU.some(s => s.id === section)) throw new Bad(400, 'Choose a part of the menu.');
  const name = offer ? old.name : text(b.name, 60, 'the dish name', true).replace(/\s+/g, ' '), type = offer ? old.type : b.type;
  if (/[<>"`\\]/.test(name)) throw new Bad(400, 'Leave out < > " ` and \\ from the dish name.');
  if (!['veg', 'egg', 'nonveg'].includes(type)) throw new Bad(400, 'Choose veg, egg or non-veg.');
  const price = (v, label) => { if (!Number.isInteger(v) || v < 1 || v > 100000) throw new Bad(400, `Enter ${label} in whole rupees.`); return v; };
  const single = price(b.single, 'the price'), full = offer || b.full == null ? null : price(b.full, 'the full price');
  if (full != null && full < single) throw new Bad(400, 'The full price is lower than the single price. Check both.');
  const removed = b.removed === true;
  if (!removed && !offer && rows.some(r => r !== old && r.section === section && !r.removed && r.name.toLowerCase() === name.toLowerCase())) throw new Bad(400, `${name} is already in this part of the menu.`);
  q.saveDish.run(old ? old.item : `${section}-new-${crypto.randomBytes(4).toString('hex')}`, section, name, type, single, full, old && !old.added ? 0 : 1, removed ? 1 : 0, new Date().toISOString());
  loadEdits();
  return stockReport();
}
const stockReport = () => ({ out: outOfStock(), edits: box.window.SARKAR_EDITS });

/* Checks what the customer sent, for a new order or a change to one. Prices come from the menu, never from the browser. */
function readOrder(b) {
  const DISHES = dishes();
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > DISHES.size) throw new Bad(400, 'Your cart is empty.');
  const used = new Set(), out = new Set(outOfStock());
  const items = b.items.map(i => {
    const d = DISHES.get(i?.id);
    if (!d || used.has(i.id)) throw new Bad(400, 'The menu has changed. Reload the page and check your cart.');
    if (out.has(d.item)) throw new Bad(400, `Sorry, ${d.name} is out of stock. Remove it from your cart to continue.`);
    if (!Number.isInteger(i.qty) || i.qty < 1 || i.qty > 200) throw new Bad(400, `Check the quantity of ${d.name}.`);
    if (i.price !== undefined && i.price !== d.price) throw new Bad(400, `The price of ${d.name} is now ₹${d.price}. Reload the page to see the new price. Your cart is kept.`);
    used.add(i.id);
    return { name: d.name, qty: i.qty, price: d.price };
  });
  if (!['Delivery', 'Takeaway'].includes(b.mode)) throw new Bad(400, 'Choose delivery or takeaway.');
  const pay = b.pay ?? 'now';
  if (!['now', 'later'].includes(pay)) throw new Bad(400, 'Choose how you want to pay.');
  const delivery = b.mode === 'Delivery';
  const phone = text(b.phone, 20, 'your mobile number', true).replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  if (!/^[6-9]\d{9}$/.test(phone)) throw new Bad(400, 'Enter a 10-digit mobile number.');
  const subtotal = items.reduce((n, i) => n + (i.price || 0) * i.qty, 0), unpriced = items.some(i => i.price == null);
  if (delivery && !unpriced && subtotal < CONFIG.minOrder) throw new Bad(400, `The minimum for delivery is ₹${CONFIG.minOrder}.`);
  const coupon = box.window.SARKAR_COUPON(text(b.coupon, 20, 'the coupon code'), b.items.map(i => ({ price: DISHES.get(i.id).price, qty: i.qty, noCoupon: DISHES.get(i.id).noCoupon })));
  if (coupon.error) throw new Bad(400, coupon.error);
  return [JSON.stringify(items), subtotal, unpriced ? null : subtotal - coupon.off, text(b.name, 80, 'your name', true), phone,
    delivery ? text(b.address, 400, 'your address', true) : '', delivery ? '' : pickupTime(b.time), text(b.note, 300, 'your note'), pay, coupon.code, coupon.off];
}

function createOrder(b) {
  const key = text(b.key, 64, 'the order key', true);
  const seen = q.byKey.get(key);           // the same submission sent twice
  if (seen) return forCustomer(seen);
  const fields = readOrder(b), now = new Date().toISOString(), id = newId(now);
  q.add.run(id, key, now, b.mode, 'received', JSON.stringify({ received: now }), ...fields);
  return forCustomer(q.get.get(id));
}

// IDs are easy to guess, so only the device that placed the order, which has its random key, may change it
function ownOrder(id, key) {
  const o = customerOrder(id);
  if (!crypto.timingSafeEqual(hash(String(key)), hash(o.client_key))) throw new Bad(403, 'Only the phone that placed this order can change this. Ask us on WhatsApp.');
  return o;
}

/* The customer adds or removes dishes. Allowed until the cafe confirms the order. */
function changeOrder(id, b) {
  const o = ownOrder(id, b.key);
  if (o.status !== 'received') throw new Bad(409, `We have already confirmed or closed order ${o.id}, so it cannot be changed here. Ask us on WhatsApp.`);
  q.change.run(b.mode, ...readOrder(b), new Date().toISOString(), o.id);
  return forCustomer(q.get.get(o.id));
}

function updateOrder(id, b) {
  const o = q.get.get(id);
  if (!o) throw new Bad(404, 'No such order.');
  if (o.status === 'received' && b.edited !== undefined && b.edited !== o.edited) throw new Bad(409, 'The customer has just changed this order. Check the new dishes and amount, then try again.');
  const status = b.status ?? o.status, total = b.total ?? o.total;
  if (![...STATUSES, 'cancelled'].includes(status)) throw new Bad(400, 'Unknown status.');
  if (total != null && (!Number.isInteger(total) || total < 0 || total > 1e6)) throw new Bad(400, 'Enter the amount in whole rupees.');
  if (total == null && !['received', 'cancelled'].includes(status)) throw new Bad(400, 'Enter the final amount first.');
  const times = JSON.parse(o.times), at = STATUSES.indexOf(status);
  if (status !== o.status) {
    times[status] = new Date().toISOString();
    if (status !== 'cancelled') { delete times.cancelled; STATUSES.slice(at + 1).forEach(s => delete times[s]); }
  }
  q.set.run(status, JSON.stringify(times), total, id);
  return forAdmin(q.get.get(id));
}

/* Orders for whole days in Indian time, both days included. */
function ordersBetween(from, to) {
  const day = s => /^\d{4}-\d\d-\d\d$/.test(s || '') ? Date.parse(s + 'T00:00:00+05:30') : NaN;
  const a = day(from), b = day(to) + 864e5;
  if (!(a < b)) throw new Bad(400, 'Choose a start date that is on or before the end date.');
  if (b - a > 366 * 864e5) throw new Bad(400, 'Choose a range of one year or less.');
  return q.between.all(new Date(a).toISOString(), new Date(b).toISOString());
}

/* ---------- visitor count ----------
   One row per browser, day and page. The visitor is a random ID made by the browser: no name, phone or IP address is kept. */
const istDay = (ago = 0) => new Date(Date.now() + 198e5 - ago * 864e5).toISOString().slice(0, 10);
const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp\/|curl|python/i;
function countVisit(b, agent) {
  if (!['home', 'track'].includes(b.page) || !/^[\w-]{16,40}$/.test(b.visitor)) throw new Bad(400, 'Unknown visit.');
  if (agent && !BOTS.test(agent)) q.visit.run(istDay(), b.visitor, b.page);
}
function visitReport() {
  const from = istDay(29), days = new Map(Array.from({ length: 30 }, (_, i) => [istDay(i), { day: istDay(i), visitors: 0, views: 0, orders: 0 }]));
  for (const r of [...q.visitDays.all(from), ...q.orderDays.all(new Date(from + 'T00:00:00+05:30').toISOString())]) if (days.has(r.day)) Object.assign(days.get(r.day), r);
  return { today: q.visitors.get(istDay()).n, week: q.visitors.get(istDay(6)).n, month: q.visitors.get(from).n, days: [...days.values()] };
}

/* ---------- requests ---------- */
const hits = new Map();
function limit(kind, ip, max, minutes) {
  const k = kind + ip, t = Date.now(), h = hits.get(k);
  if (!h || h.until < t) { hits.set(k, { n: 1, until: t + minutes * 6e4 }); return; }
  if (++h.n > max) throw new Bad(429, 'Too many tries. Please wait a few minutes.');
}
const sessions = new Map(), SESSION_MS = 7 * 864e5;
setInterval(() => { const t = Date.now(); for (const [k, h] of hits) if (h.until < t) hits.delete(k); for (const [k, u] of sessions) if (u < t) sessions.delete(k); }, 6e4).unref();
const sid = req => /(?:^|;\s*)admin=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
const requireAdmin = req => { if (!(sessions.get(sid(req)) > Date.now())) throw new Bad(401, 'Please sign in.'); };
const cookie = (v, age) => `admin=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${PROXY ? '; Secure' : ''}`;
const hash = s => crypto.createHash('sha256').update(s).digest();

async function body(req) {
  if (!/^application\/json/.test(req.headers['content-type'] || '')) throw new Bad(415, 'Send JSON.');
  const parts = []; let n = 0;
  for await (const c of req) { if ((n += c.length) > 16384) throw new Bad(413, 'That is too long.'); parts.push(c); }
  let b; try { b = JSON.parse(Buffer.concat(parts).toString()); } catch { /* handled below */ }
  if (!b || typeof b !== 'object') throw new Bad(400, 'Could not read that.');
  return b;
}

const customerOrder = id => {
  const o = q.get.get(id.toUpperCase());
  if (!o) throw new Bad(404, 'We could not find that order ID. Check it and try again.');
  return o;
};

async function api(req, res, url) {
  const ip = (PROXY && req.headers['x-real-ip']) || req.socket.remoteAddress, at = `${req.method} ${url.pathname}`;
  let m;
  if (at === 'POST /api/orders') { limit('order', ip, 30, 10); return [201, createOrder(await body(req))]; }
  if ((m = /^GET \/api\/orders\/([\w-]{1,20})$/.exec(at))) {
    limit('track', ip, 120, 1);
    const o = customerOrder(m[1]);
    return [200, forCustomer(o)];
  }
  if ((m = /^POST \/api\/orders\/([\w-]{1,20})\/change$/.exec(at))) { limit('order', ip, 30, 10); return [200, changeOrder(m[1], await body(req))]; }
  if ((m = /^POST \/api\/orders\/([\w-]{1,20})\/pay$/.exec(at))) {
    limit('pay', ip, 60, 10);
    const { pay, key } = await body(req), o = ownOrder(m[1], key);
    if (!['now', 'later'].includes(pay)) throw new Bad(400, 'Choose how you want to pay.');
    if (['done', 'cancelled'].includes(o.status)) throw new Bad(400, 'This order is already closed.');
    q.setPay.run(pay, o.id);
    return [200, forCustomer(q.get.get(o.id))];
  }
  if (at === 'GET /api/stock') return [200, { out: outOfStock() }];
  if (at === 'POST /api/visit') { limit('visit', ip, 300, 10); countVisit(await body(req), req.headers['user-agent']); return [200, { ok: true }]; }
  if (at === 'POST /api/admin/login') {
    limit('login', ip, 10, 15);
    const b = await body(req);
    if (!crypto.timingSafeEqual(hash(String(b.password)), hash(PASSWORD))) throw new Bad(403, 'Wrong password.');
    const s = crypto.randomBytes(32).toString('base64url');
    sessions.set(s, Date.now() + SESSION_MS); res.setHeader('Set-Cookie', cookie(s, SESSION_MS / 1000));
    return [200, { ok: true }];
  }
  if (url.pathname.startsWith('/api/admin/')) {
    requireAdmin(req);
    if (at === 'POST /api/admin/logout') { sessions.delete(sid(req)); res.setHeader('Set-Cookie', cookie('', 0)); return [200, { ok: true }]; }
    if (at === 'GET /api/admin/stock') return [200, stockReport()];
    if (at === 'POST /api/admin/dish') return [200, saveDish(await body(req))];
    if (at === 'POST /api/admin/stock') return [200, setStock(await body(req))];
    if (at === 'GET /api/admin/visits') return [200, visitReport()];
    if (at === 'GET /api/admin/orders') {
      const p = url.searchParams;
      return [200, (p.has('from') ? ordersBetween(p.get('from'), p.get('to')) : q.active.all()).map(forAdmin)];
    }
    if ((m = /^PATCH \/api\/admin\/orders\/([\w-]{1,20})$/.exec(at))) return [200, updateOrder(m[1], await body(req))];
  }
  throw new Bad(404, 'Not found.');
}

/* Only these files are public. The database, .env and this file are not. */
const PAGES = { '/': 'index.html', '/index.html': 'index.html', '/track': 'track.html', '/admin': 'admin.html', '/offline': 'offline.html', '/sw.js': 'sw.js', '/manifest.webmanifest': 'manifest.webmanifest' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
function file(req, res, p) {
  const rel = Object.hasOwn(PAGES, p) ? PAGES[p] : /^\/(css|js|images)(\/[\w-]+)*\/[\w-]+(\.[\w-]+)*\.\w+$/.test(p) ? p.slice(1) : null;
  const type = rel && TYPES[path.extname(rel)];
  fs.readFile(path.join(ROOT, type ? rel : 'none'), (err, data) => {
    if (!type || err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Page not found'); }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': rel.startsWith('images/') ? 'public, max-age=86400' : 'no-cache' });
    if (rel === 'js/menu.js') data = `${data}\nwindow.SARKAR_EDITS = ${JSON.stringify(box.window.SARKAR_EDITS)};\n`;
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}

http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  try {
    const url = new URL(req.url, 'http://site');
    if (!url.pathname.startsWith('/api/')) {
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new Bad(405, 'Not allowed.');
      return file(req, res, url.pathname);
    }
    const [code, data] = await api(req, res, url);
    res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data));
  } catch (e) {
    if (!(e instanceof Bad) && e.code !== 'ERR_INVALID_URL') console.error(e);
    const code = e instanceof Bad ? e.code : e.code === 'ERR_INVALID_URL' ? 400 : 500;
    res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ error: e instanceof Bad ? e.message : 'Something went wrong. Please try again.' }));
  }
}).listen(PORT, () => console.log(`The Sarkar Cafe & Kitchen: http://localhost:${PORT}  (admin panel: /admin)`));
