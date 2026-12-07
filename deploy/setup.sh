#!/usr/bin/env bash
# One-time setup for an Ubuntu 22.04/24.04 server (Oracle Cloud Always Free VM).
# Usage:  sudo bash deploy/setup.sh  your-site.duckdns.org  https://github.com/you/school-website.git
set -euo pipefail
DOMAIN="${1:?give your domain, e.g. awutuman.duckdns.org}"
REPO="${2:?give the git repo URL}"
APP_DIR=/opt/school
APP_USER=school

# Node 22 + Caddy (automatic free HTTPS)
apt-get update
apt-get install -y curl git debian-keyring debian-archive-keyring apt-transport-https gpg
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
apt-get update && apt-get install -y caddy

# 2 GB swap so the React build does not run out of memory on small VMs
if ! swapon --show | grep -q swapfile; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

id -u $APP_USER >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin $APP_USER
[ -d $APP_DIR/.git ] || git clone "$REPO" $APP_DIR
cd $APP_DIR
git pull --ff-only || true
npm install --no-audit --no-fund
CI=false npm run build

# server settings (only written the first time)
if [ ! -f server/.env ]; then
  ADMIN_PASS="${ADMIN_PASS:-$(head -c 12 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 14)}"
  cat > server/.env <<ENV
PORT=4000
SITE_URL=https://$DOMAIN
TRUST_PROXY=true
ADMIN_EMAIL=${ADMIN_EMAIL:-admin@$DOMAIN}
ADMIN_PASSWORD=$ADMIN_PASS
ADMIN_NAME=School Administrator
ENV
  echo ">>> First admin login:  ${ADMIN_EMAIL:-admin@$DOMAIN}  /  $ADMIN_PASS"
fi
chown -R $APP_USER:$APP_USER $APP_DIR
chmod 600 server/.env

cp deploy/school-api.service /etc/systemd/system/school-api.service
sed "s/YOUR_DOMAIN/$DOMAIN/" deploy/Caddyfile.example > /etc/caddy/Caddyfile
systemctl daemon-reload
systemctl enable --now school-api
systemctl restart caddy

# Oracle's Ubuntu images block web ports in the OS firewall – open 80/443
if command -v iptables >/dev/null; then
  iptables -C INPUT -p tcp --dport 80 -j ACCEPT 2>/dev/null || iptables -I INPUT 5 -p tcp --dport 80 -j ACCEPT
  iptables -C INPUT -p tcp --dport 443 -j ACCEPT 2>/dev/null || iptables -I INPUT 5 -p tcp --dport 443 -j ACCEPT
  apt-get install -y iptables-persistent >/dev/null 2>&1 || true
  netfilter-persistent save >/dev/null 2>&1 || true
fi

# nightly database backup (keeps 14 days)
cp deploy/backup.sh /etc/cron.daily/school-backup && chmod +x /etc/cron.daily/school-backup
echo "Done. Open https://$DOMAIN"
