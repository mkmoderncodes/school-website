#!/bin/sh
# Daily: consistent copy of the database + uploads, keep 14 days.
cd /opt/school || exit 1
su -s /bin/sh school -c "node server/admin-cli.js backup" >/dev/null 2>&1
tar -czf server/data/backups/uploads-$(date +%F).tar.gz -C server/data uploads 2>/dev/null
chown -R school:school server/data/backups
find server/data/backups -type f -mtime +14 -delete
