#!/bin/sh
# Daily backup of the orders database. Runs on the server from /etc/cron.d/thesarkar-backup.
# Makes a safe copy while the site is running, checks it can be opened, and keeps the last 30 days
# in /docker/thesarkar/backups. Restore steps are in README.md.
set -eu
umask 077
cd /docker/thesarkar
mkdir -p backups
TODAY=$(TZ=Asia/Kolkata date +%F)
TMP=data/.daily-backup.db
rm -f "$TMP"
trap 'rm -f "$TMP"' EXIT
COUNT=$(docker run --rm --network none -u node -v /docker/thesarkar/data:/data node:24-alpine node --no-warnings -e '
  const { DatabaseSync } = require("node:sqlite");
  new DatabaseSync("/data/orders.db").exec("VACUUM INTO \x27/data/.daily-backup.db\x27");
  const copy = new DatabaseSync("/data/.daily-backup.db", { readOnly: true });
  if (copy.prepare("PRAGMA integrity_check").get().integrity_check !== "ok") throw new Error("The copy is damaged");
  console.log(copy.prepare("SELECT COUNT(*) n FROM orders").get().n);')
gzip -c "$TMP" > "backups/.new.gz"
gzip -t "backups/.new.gz"
mv "backups/.new.gz" "backups/orders-$TODAY.db.gz"
# Only files this script made, and only after a good new backup
ls -1 backups/orders-????-??-??.db.gz | sort | head -n -30 | xargs -r rm -f --
echo "$(TZ=Asia/Kolkata date '+%F %T') saved orders-$TODAY.db.gz with $COUNT orders"
