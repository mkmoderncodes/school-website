#!/usr/bin/env bash
# Deploy new code after you push to GitHub:  sudo bash /opt/school/deploy/update.sh
set -euo pipefail
cd /opt/school
git pull --ff-only
npm install --no-audit --no-fund
CI=false npm run build
chown -R school:school /opt/school
systemctl restart school-api
echo "Updated."
