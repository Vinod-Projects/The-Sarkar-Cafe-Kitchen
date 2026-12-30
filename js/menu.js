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
  ]}
];

/* New Year offers: [name, type, price, portion, photo in images/offers].
   lastDay: 'YYYY-MM-DD' takes the offers down after that day. '' keeps them up until you remove them. */
window.SARKAR_OFFERS = { lastDay: '2027-01-05', items: [
  ['Chicken Kabab', 'nonveg', 100, '6 pieces', 'chicken-kabab'],
  ['Reshmi Kabab', 'nonveg', 100, '6 pieces', 'reshmi-kabab'],
  ['Chicken Wings', 'nonveg', 140, '4 pieces', 'wings'],
  ['Leg Pieces', 'nonveg', 150, '2 pieces', 'leg-pieces'],
  ['Tandoori Full Bird', 'nonveg', 449, '', 'tandoori-full-bird'],
  ['Paneer Tikka', 'veg', 110, '', 'paneer-tikka'],
  ['Paneer Manchurian', 'veg', 149, '', 'paneer-manchurian']
]};

/* Turns the lists above into things that can be ordered. Used by the pages and by server.js. */
window.SARKAR_BUILD = () => {
  const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
  const sections = window.SARKAR_MENU.map(s => ({ id: s.id, name: s.name, items: s.items.map(([name, type, single, full]) => {
    const id = s.id + '-' + slug(name);
    const sizes = full == null ? [{ id, item: id, name, type, price: single, size: '' }]
      : [{ id, item: id, name: name + ' (Single)', type, price: single, size: 'Single' }, { id: id + '-full', item: id, name: name + ' (Full)', type, price: full, size: 'Full' }];
    return { id, name, type, sizes };
  }) }));
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }), { lastDay, items } = window.SARKAR_OFFERS;
  const offers = lastDay && today > lastDay ? [] : items.map(([name, type, price, portion, photo]) =>
    ({ id: 'offer-' + slug(name), item: 'offer-' + slug(name), name: `${name}${portion ? `, ${portion}` : ''} (New Year offer)`, title: name, type, price, portion, photo, offer: true }));
  return { sections, offers, all: [...sections.flatMap(s => s.items.flatMap(i => i.sizes)), ...offers] };
};
