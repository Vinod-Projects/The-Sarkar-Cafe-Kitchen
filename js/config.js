/* Business details. Edit this file to update the site.
   Anything left as '' stays hidden on the site until you fill it in. */
window.SARKAR = {
  phone: '919573636080',            // calls, country code first, digits only
  phoneLabel: '+91 95736 36080',
  whatsapp: '919573636080',         // WhatsApp orders, digits only

  upiId: '9032752623@ibl',          // e.g. 'name@bank'. Shows "Pay by UPI" as soon as an order is placed
  upiName: 'THE Sarkar',                      // payee name exactly as shown in the UPI app

  address: 'Beside Elegance Apartments, Mettukaniguda, Gajularamaram, Hyderabad 500055',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=The+Sarkar+Cafe+%26+Kitchen%2C+Beside+Elegance+Apartments%2C+Mettukaniguda%2C+Gajularamaram%2C+Hyderabad+500055',  // a search; replace with your own Google Maps share link
  hours: 'Every day, 11 am to 11 pm',
  openHour: 11, closeHour: 23,      // the same hours on a 24-hour clock, Indian time. Outside them, orders are taken with a notice.
                                    // Pickup times must be inside them. Restart the server after changing these

  deliveryKm: 2,                    // delivery distance; also change deliveryNote below
  freeDeliveryFrom: 199,            // orders of this many rupees or more are delivered free, 0 = no such offer
  minOrder: 0,                      // smaller delivery orders are refused, 0 = accept any
  deliveryNote: 'We deliver within 2 km of the cafe. Farther away? Choose takeaway, or ask about a bulk order.',
  // Coupon for the whole bill, before delivery. Works on orders above this many rupees, up to the end of lastDay (Indian time).
  // Party packs are left out: they get no discount and do not count towards the amount.
  // The ribbon on the main page shows it. code: '' = no coupon. Restart the server after a change
  coupon: { code: 'NEWYEAR', percent: 5, above: 199, lastDay: '2027-01-05' },
  bulkNote: 'We deliver bulk orders all over Hyderabad.',

  // FeedbackHub forms: the anniversary and New Year one until the end of 1 January 2027 (Indian time), then the general one. '' hides every feedback link
  feedbackUrl: Date.now() < Date.parse('2027-01-02T00:00:00+05:30') ? 'https://feedback.vjsolutions.tech/f/k3rL9GCAIb' : 'https://feedback.vjsolutions.tech/f/4GKA_bkV0o',
  instagram: '',
  fssai: ''
};
