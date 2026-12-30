/* The menu.
   Each dish: [name, type, single price, full price]
   type: 'veg' | 'egg' | 'nonveg'. Leave out the full price for one-size dishes.
   A price of null means "price on request". Restart the server after a change. */
window.SARKAR_MENU = [
  { id: 'biryani', name: 'Biryani', items: [
    ['Chicken Dum Biryani', 'nonveg', 119, 229],
    ['Chicken Dum Biryani Family Pack', 'nonveg', 449],
    ['Chicken Dum Biryani Jumbo Pack', 'nonveg', 649],
    ['Chicken Fry Piece Biryani', 'nonveg', 149, 279],
    ['Chilli Chicken Biryani', 'nonveg', 169, 329],
    ['Chicken 65 Biryani', 'nonveg', 169, 329],
    ['Kaju Chicken Fry Biryani', 'nonveg', 219, 429],
    ['Gongura Chicken Biryani', 'nonveg', 219, 429],
    ['Gongura Kaju Chicken Biryani', 'nonveg', 269, 529],
    ['Palak Chicken Biryani', 'nonveg', 219, 329],
    ['Palak Kaju Chicken Biryani', 'nonveg', 249, 329],
    ['Avakaya Chicken Biryani', 'nonveg', 219, 329],
    ['Ulavacharu Chicken Biryani', 'nonveg', 319, 629],
    ['Prawns Biryani', 'nonveg', 219, 429],
    ['Egg Biryani', 'egg', 169, 329],
    ['Kaju Paneer Biryani', 'veg', 219],
    ['Paneer Biryani', 'veg', 169],
    ['Kaju Biryani', 'veg', 169],
    ['Mushroom Biryani', 'veg', 169],
    ['Extra Biryani Rice', 'nonveg', 70],
    ['Extra Piece', 'nonveg', 79]
  ]},
  { id: 'rice', name: 'Rice', items: [
    ['Veg Fried Rice', 'veg', 80, 150],
    ['Veg Schezwan Rice', 'veg', 90, 170],
    ['Veg Manchurian Rice', 'veg', 90, 170],
    ['Veg Schezwan Manchurian Rice', 'veg', 100, 190],
    ['Jeera Rice', 'veg', 80, 150],
    ['Paneer Fried Rice', 'veg', 120, 230],
    ['Egg Fried Rice', 'egg', 90, 170],
    ['Double Egg Fried Rice', 'egg', 100, 190],
    ['Egg Schezwan Fried Rice', 'egg', 100, 190],
    ['Egg Soft Fried Rice', 'egg', 90, 170],
    ['Egg Veg Manchurian Rice', 'egg', 100, 190],
    ['Chicken Fried Rice', 'nonveg', 100],
    ['Chicken Soft Fried Rice', 'nonveg', 90, 170],
    ['Chicken Egg Fried Rice', 'nonveg', 100, 190],
    ['Chicken Double Egg Fried Rice', 'nonveg', 110, 210],
    ['Chicken Schezwan Fried Rice', 'nonveg', 120, 230],
    ['Chicken Triple Egg Rice', 'nonveg', 130, 250]
  ]},
  { id: 'noodles', name: 'Noodles', items: [
    ['Veg Noodles', 'veg', 80, 150],
    ['Schezwan Noodles', 'veg', 90, 170],
    ['Veg Manchurian Noodles', 'veg', 80, 170],
    ['Veg Schezwan Manchurian Noodles', 'veg', 100, 190],
    ['Jeera Noodles', 'veg', 80, 150],
    ['Paneer Noodles', 'veg', 120, 230],
    ['Egg Noodles', 'egg', 90, 170],
    ['Double Egg Noodles', 'egg', 100, 190],
    ['Egg Schezwan Noodles', 'egg', 100, 190],
    ['Egg Soft Noodles', 'egg', 90, 170],
    ['Egg Veg Manchurian Noodles', 'egg', 100, 190],
    ['Chicken Soft Noodles', 'nonveg', 100, 190],
    ['Chicken Egg Noodles', 'nonveg', 100, 190],
    ['Chicken Double Egg Noodles', 'nonveg', 120, 230],
    ['Chicken Schezwan Noodles', 'nonveg', 120, 230],
    ['Chicken Triple Egg Noodles', 'nonveg', 130, 250]
  ]},
  { id: 'starters', name: 'Manchurian and starters', items: [
    ['Veg Manchurian', 'veg', 80, 150],
    ['Egg Manchurian', 'egg', 100, 190],
    ['Chicken Manchurian', 'nonveg', 110, 210],
    ['Chicken 65', 'nonveg', 110, 210],
    ['Chilli Chicken', 'nonveg', 110, 210]
  ]},
  { id: 'curries', name: 'Curries and breads', items: [
    ['Chicken Curry', 'nonveg', 119, 229],
    ['Butter Chicken', 'nonveg', 169, 329],
    ['Chapala Pulusu', 'nonveg', 119, 229],
    ['Prawns Curry', 'nonveg', 169, 329],
    ['Kaju Masala', 'veg', 140, 270],
    ['Kaju Paneer', 'veg', 170, 330],
    ['Paneer Butter Masala', 'veg', 170, 330],
    ['Kaju Paneer Butter Masala', 'veg', 220, 430],
    ['Butter Naan (1 piece)', 'veg', 49],
    ['Chapathi (1 piece)', 'veg', 39]
  ]},
  // Filled from the admin panel. A part of the menu with no dishes stays hidden from customers.
  { id: 'drinks', name: 'Drinks', items: [] }
];

/* New Year offers: [name, type, price, portion, photo in images/offers, what is in a pack (optional)].
   lastDay: 'YYYY-MM-DD' takes the offers down after that day. '' keeps them up until you remove them. */
window.SARKAR_OFFERS = { lastDay: '2027-01-05', items: [
  ['Mixed Party Pack', 'nonveg', 1199, 'Serves 5 to 6', 'mixed-party-pack', 'Chicken Dum Biryani (Full), Paneer Kaju Biryani (Full), Chicken Wings, Paneer Tikka, Veg Manchurian, Chicken Manchurian and a 1.5 litre cool drink'],
  ['Chicken Party Pack', 'nonveg', 999, 'Serves 5 to 6', 'chicken-party-pack', 'Chicken Biryani Family Pack, Chicken Joints, Chicken Wings, Chilli Chicken or Chicken Manchurian (write your choice in the order note) and a 1.5 litre cool drink'],
  ['Veg Party Pack', 'veg', 999, 'Serves 5 to 6', 'veg-party-pack', 'Paneer Kaju Biryani Family Pack, Veg Manchurian, Paneer Tikka and a 1.5 litre cool drink'],
  ['Chicken Kabab', 'nonveg', 100, '6 pieces', 'chicken-kabab'],
  ['Reshmi Kabab', 'nonveg', 100, '6 pieces', 'reshmi-kabab'],
  ['Chicken Wings', 'nonveg', 140, '4 pieces', 'wings'],
  ['Leg Pieces', 'nonveg', 150, '2 pieces', 'leg-pieces'],
  ['Tandoori Full Bird', 'nonveg', 449, '', 'tandoori-full-bird'],
  ['Paneer Tikka', 'veg', 110, '', 'paneer-tikka'],
  ['Paneer Manchurian', 'veg', 149, '', 'paneer-manchurian']
]};

/* Turns the lists above into things that can be ordered. Used by the pages and by server.js.
   SARKAR_EDITS holds the changes made in the admin panel (prices, new and removed dishes). server.js adds it to the end of this file,
   and it wins over the lists above. */
window.SARKAR_BUILD = () => {
  const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
  const edits = window.SARKAR_EDITS || [], edited = r => ({ ...r, ...edits.find(e => e.item === r.item) });
  const rows = window.SARKAR_MENU.flatMap(s => [
    ...s.items.map(([name, type, single, full]) => edited({ item: s.id + '-' + slug(name), section: s.id, name, type, single, full: full ?? null })),
    ...edits.filter(e => e.added && e.section === s.id)]);
  const sections = window.SARKAR_MENU.map(s => ({ id: s.id, name: s.name, items: rows.filter(r => r.section === s.id && !r.removed).map(({ item: id, name, type, single, full }) => {
    const sizes = full == null ? [{ id, item: id, name, type, price: single, size: '' }]
      : [{ id, item: id, name: name + ' (Single)', type, price: single, size: 'Single' }, { id: id + '-full', item: id, name: name + ' (Full)', type, price: full, size: 'Full' }];
    return { id, name, type, sizes };
  }) })).filter(s => s.items.length);
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }), { lastDay, items } = window.SARKAR_OFFERS;
  const offerRows = lastDay && today > lastDay ? [] : items.map(([name, type, single, portion, photo, contents]) => edited({ item: 'offer-' + slug(name), section: 'offers', name, type, single, full: null, portion, photo, contents }));
  const offers = offerRows.filter(r => !r.removed).map(({ item, name, type, single, portion, photo, contents }) =>
    ({ id: item, item, name: `${name}${portion ? `, ${portion}` : ''} (New Year offer)`, title: name, type, price: single, portion, photo, contents, noCoupon: !!contents, offer: true }));
  return { sections, offers, all: [...sections.flatMap(s => s.items.flatMap(i => i.sizes)), ...offers], rows: [...rows, ...offerRows] };
};

/* Checks a coupon code. Used by the checkout and again by server.js, so both always agree.
   lines: [{ price, qty, noCoupon }]. Party packs are left out of the discount and of the minimum. */
window.SARKAR_COUPON = (typed, lines) => {
  const c = window.SARKAR.coupon, code = String(typed || '').trim().toUpperCase(), IST = { timeZone: 'Asia/Kolkata' };
  if (!code) return { code: '', off: 0 };
  if (!c?.code || code !== c.code) return { code: '', off: 0, error: 'That coupon code is not valid.' };
  if (new Date().toLocaleDateString('en-CA', IST) > c.lastDay)
    return { code: '', off: 0, error: `${code} ended on ${new Date(c.lastDay + 'T12:00:00+05:30').toLocaleDateString('en-IN', { ...IST, day: 'numeric', month: 'long' })}.` };
  const packs = lines.some(l => l.noCoupon), amount = lines.reduce((n, l) => n + (l.noCoupon ? 0 : (l.price || 0) * l.qty), 0);
  if (!(amount > c.above)) return { code: '', off: 0, error: packs ? `${code} does not apply to party packs. It needs other dishes above ₹${c.above}.` : `${code} works on orders above ₹${c.above}.` };
  return { code, off: Math.round(amount * c.percent / 100), packs };
};
