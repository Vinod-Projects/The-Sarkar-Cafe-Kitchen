# The Sarkar Cafe & Kitchen

Menu, cart, WhatsApp ordering, order tracking and an admin panel. Needs Node.js 22.13 or newer. No packages to install.

## Run it

1. Copy `.env.example` to `.env` and set `ADMIN_PASSWORD` (at least 10 characters).
2. `npm start`
3. Open http://localhost:3000. The admin panel is at `/admin`, tracking is at `/track`.

## Change things

- `js/config.js`: the coupon code, phone, WhatsApp, UPI ID, address, hours, delivery minimum. Empty values stay hidden.
- `js/menu.js`: dishes and prices. `null` means "price on request". New Year offers are at the bottom; set `lastDay` to end them automatically.

Restart the server after editing either file, because it checks prices itself.

## The app

**Install our app** on the main page adds the site to a phone's home screen, with no app store. It is the same site, so changes show at once.
`manifest.webmanifest` holds its name and icons (`images/app-*.png`), `js/install.js` the button, and `sw.js` shows `offline.html` without internet.

## How orders work

Placing an order saves it and gives the customer an ID such as `TSK_2912_001`: day, month, then that day's order number. They then send it on WhatsApp.
Customers choose to pay now by UPI, or on delivery or at pickup. The site cannot see payments, so check your UPI app.
In the admin panel you confirm the final amount and move the order along; the tracking page updates every 15 seconds.
The Menu tab of the admin panel marks dishes out of stock, changes prices and names, and adds or removes dishes. These changes are kept in the orders database and win over `js/menu.js`.
The Visitors tab of the admin panel counts visitors, page views and orders per day. It keeps a random ID per browser, not names, numbers or IP addresses.
Anyone with an order ID can see its dishes, total and status, but not the name, phone or address.
Only the phone that placed an order can change its payment choice, or its dishes until you confirm it.

**Active now** lists open orders and refreshes every 10 seconds. **By date** lists every order day by day with totals.

Orders are kept in `data/orders.db`. Back that folder up.

## Put it online

It runs on the same Hostinger server as Yuki Colours, as its own Docker project behind Traefik.

1. In the DNS settings of `vjsolutions.tech`, add an **A record**: name `thesarkar`, value `200.97.178.125`. Wait until it resolves.
2. From this folder, create the server folders and copy the files:

       ssh root@srv2242504.hstgr.cloud "mkdir -p /docker/thesarkar/site /docker/thesarkar/data && chown 1000:1000 /docker/thesarkar/data"
       scp deploy/docker-compose.yml root@srv2242504.hstgr.cloud:/docker/thesarkar/
       scp -r index.html track.html admin.html offline.html sw.js manifest.webmanifest server.js package.json css js images root@srv2242504.hstgr.cloud:/docker/thesarkar/site/

3. On the server, create `/docker/thesarkar/.env` with one line, `ADMIN_PASSWORD=your-password` (at least 10 characters).
4. Start it: `cd /docker/thesarkar && docker compose up -d`
5. Open https://thesarkar.vjsolutions.tech and place a test order.

To publish a change, run the last `scp` line again, then `docker compose restart` in `/docker/thesarkar`.
Never delete or overwrite `/docker/thesarkar/data`: it holds the orders.

## Backups

The server saves a copy of the orders every day at 4:30 am Indian time in `/docker/thesarkar/backups` and keeps the last 30 days.
`deploy/backup.sh` does it, started by `/etc/cron.d/thesarkar-backup`; `backup.log` in that folder shows each run. Run `/docker/thesarkar/backup.sh` to make one now.
The copies are on the same server, so keep some elsewhere too.

To restore one, on the server (this replaces all current orders):

    cd /docker/thesarkar && docker compose stop
    mkdir -p before-restore && mv data/orders.db* before-restore/
    gunzip -c backups/orders-YYYY-MM-DD.db.gz > data/orders.db && chown 1000:1000 data/orders.db
    docker compose start
