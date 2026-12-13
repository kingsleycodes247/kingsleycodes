#!/usr/bin/env bash
# Run as your normal user (NOT root), from the cloned project:
#     cd /var/www/kingsleycodes && bash backend/deploy/2-install-site.sh
# Safe to run again: it keeps your existing .env, database and superuser.
set -euo pipefail

DOMAIN="kingsleycodes.com"
APP_DIR="/var/www/kingsleycodes"
APP_USER="$(id -un)"
say() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31mSTOP: %s\033[0m\n' "$*" >&2; exit 1; }
trap 'echo; echo "The script stopped at line $LINENO. Copy the red or last lines above and send them to Claude."' ERR

[ "$(id -u)" -ne 0 ] || die "Run this as your normal user, not root."
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$HERE/../.." && pwd)"
[ "$REPO" = "$APP_DIR" ] || die "The project must be in $APP_DIR, but it is in $REPO."
BACKEND="$APP_DIR/backend"
PY="$APP_DIR/venv/bin/python"
[ -f "$BACKEND/frontend_dist/index.html" ] || die "backend/frontend_dist is missing. On your PC run: npm run build (in the frontend folder), commit, push, then git pull here."
compgen -G "$BACKEND/core/migrations/0001_*.py" >/dev/null || die "No migration files found. On your PC run: python manage.py makemigrations core blog leads analytics, commit and push."

sudo -v

pg() { (cd /tmp && sudo -u postgres "$@"); }

say "Installing system packages"
sudo DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a apt-get update -y
sudo DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a apt-get install -y python3-venv python3-dev nginx postgresql git certbot python3-certbot-nginx openssl curl

say "Python environment"
[ -d "$APP_DIR/venv" ] || python3 -m venv "$APP_DIR/venv"
"$APP_DIR/venv/bin/pip" install -r "$BACKEND/requirements.txt"

FIRST_RUN=0
if [ -f "$BACKEND/.env" ]; then
  say "Found an existing .env, keeping it"
else
  FIRST_RUN=1
  say "Creating the database and your private settings (.env)"
  read -rp "Your email address (for the HTTPS certificate and enquiry emails): " MY_EMAIL
  [ -n "$MY_EMAIL" ] || die "An email address is required."
  EMAIL_HOST=""; EMAIL_USER=""; EMAIL_PASS=""
  read -rp "Do you already have SMTP email details (Brevo, Resend, etc.)? [y/N] " HAVE_SMTP
  if [[ "${HAVE_SMTP:-n}" =~ ^[Yy] ]]; then
    read -rp "  SMTP host: " EMAIL_HOST
    read -rp "  SMTP username: " EMAIL_USER
    read -rsp "  SMTP password (hidden): " EMAIL_PASS; echo
  fi

  DB_PASS="$(openssl rand -hex 24)"
  SECRET="$(python3 -c 'import secrets; print(secrets.token_urlsafe(60))')"
  ADMIN_PATH="manage-$(openssl rand -hex 4)/"

  if [ "$(pg psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='kc'")" = "1" ]; then
    pg psql -c "ALTER USER kc WITH PASSWORD '$DB_PASS';"
  else
    pg psql -c "CREATE USER kc WITH PASSWORD '$DB_PASS';"
  fi
  if [ "$(pg psql -tAc "SELECT 1 FROM pg_database WHERE datname='kingsleycodes'")" != "1" ]; then
    pg createdb -O kc kingsleycodes
  fi

  cat > "$BACKEND/.env" <<ENVFILE
DEBUG=False
SECRET_KEY=$SECRET
SITE_URL=https://www.$DOMAIN
ALLOWED_HOSTS=$DOMAIN,www.$DOMAIN
CSRF_TRUSTED_ORIGINS=https://$DOMAIN,https://www.$DOMAIN
DB_NAME=kingsleycodes
DB_USER=kc
DB_PASSWORD=$DB_PASS
DB_HOST=127.0.0.1
DB_PORT=5432
ADMIN_URL=$ADMIN_PATH
CONTACT_RECIPIENT=$MY_EMAIL
DEFAULT_FROM_EMAIL=Kingsley Codes <no-reply@$DOMAIN>
SEND_AUTOREPLY=True
EMAIL_HOST=$EMAIL_HOST
EMAIL_PORT=587
EMAIL_HOST_USER=$EMAIL_USER
EMAIL_HOST_PASSWORD="$EMAIL_PASS"
EMAIL_USE_TLS=True
SECURE_SSL_REDIRECT=False
SECURE_HSTS_SECONDS=0
ENVFILE
  chmod 640 "$BACKEND/.env"
  sudo chgrp www-data "$BACKEND/.env"
  echo "$MY_EMAIL" > "$HOME/.kc-certbot-email"
fi

say "Setting up the database tables and files"
cd "$BACKEND"
mkdir -p media .cache
"$PY" manage.py migrate --noinput
"$PY" manage.py collectstatic --noinput
if [ "$FIRST_RUN" = "1" ]; then
  "$PY" manage.py seed_content
fi
SUPERS="$("$PY" manage.py shell -c "from django.contrib.auth import get_user_model as g; print(g().objects.filter(is_superuser=True).count())" | tail -n 1)"
if [ "$SUPERS" = "0" ]; then
  say "Create your Studio login (a superuser)"
  "$PY" manage.py createsuperuser
fi
sudo chown -R www-data:www-data media .cache

say "Starting the app (gunicorn)"
sudo cp "$HERE/gunicorn-kingsleycodes.service" /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable gunicorn-kingsleycodes
sudo systemctl restart gunicorn-kingsleycodes
sleep 3
if ! systemctl is-active --quiet gunicorn-kingsleycodes; then
  sudo journalctl -u gunicorn-kingsleycodes -n 40 --no-pager
  die "The app did not start. The lines above say why."
fi

say "Nginx (the public front door)"
sudo cp "$HERE/kc_proxy.conf" /etc/nginx/kc_proxy.conf
[ -f /etc/nginx/sites-available/kingsleycodes ] || sudo cp "$HERE/nginx-kingsleycodes.conf" /etc/nginx/sites-available/kingsleycodes
sudo ln -sf /etc/nginx/sites-available/kingsleycodes /etc/nginx/sites-enabled/kingsleycodes
sudo sed -i 's/^\s*#\s*server_tokens off;/\tserver_tokens off;/' /etc/nginx/nginx.conf
sudo nginx -t
sudo systemctl reload nginx
if curl -fsS -o /dev/null -H "Host: www.$DOMAIN" http://127.0.0.1/; then
  echo "Local test passed: the site answers."
else
  die "The site did not answer on this server. Run: sudo journalctl -u gunicorn-kingsleycodes -n 40 --no-pager"
fi

say "Nightly backups (03:15, kept 7 days)"
sudo tee /usr/local/bin/kc-backup.sh >/dev/null <<BACKUP
#!/usr/bin/env bash
set -euo pipefail
umask 077
cd /tmp
DEST=/var/backups/kingsleycodes
mkdir -p "\$DEST"
STAMP=\$(date +%F)
sudo -u postgres pg_dump kingsleycodes | gzip > "\$DEST/db-\$STAMP.sql.gz"
tar czf "\$DEST/media-\$STAMP.tgz" -C $BACKEND media
find "\$DEST" -type f -mtime +7 -delete
chown -R $APP_USER:$APP_USER "\$DEST"
BACKUP
sudo chmod +x /usr/local/bin/kc-backup.sh
echo "15 3 * * * root /usr/local/bin/kc-backup.sh" | sudo tee /etc/cron.d/kc-backup >/dev/null
sudo chmod 644 /etc/cron.d/kc-backup
sudo /usr/local/bin/kc-backup.sh && echo "First backup saved in /var/backups/kingsleycodes"

say "HTTPS certificate"
SERVER_IPS=" $(hostname -I) "
DNS_OK=1
for h in "$DOMAIN" "www.$DOMAIN"; do
  ip="$(getent ahostsv4 "$h" | awk 'NR==1{print $1}' || true)"
  if [ -z "$ip" ] || [[ "$SERVER_IPS" != *" $ip "* ]]; then
    echo "DNS check: $h points to ${ip:-nothing}, not to this server."
    DNS_OK=0
  fi
done
CB_EMAIL="$(cat "$HOME/.kc-certbot-email" 2>/dev/null || true)"
if [ "$DNS_OK" = "1" ] && [ -n "$CB_EMAIL" ]; then
  if sudo certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --agree-tos -m "$CB_EMAIL" --redirect; then
    sed -i 's/^SECURE_SSL_REDIRECT=.*/SECURE_SSL_REDIRECT=True/; s/^SECURE_HSTS_SECONDS=.*/SECURE_HSTS_SECONDS=3600/' "$BACKEND/.env"
    sudo systemctl restart gunicorn-kingsleycodes
    HTTPS_DONE=1
  fi
fi

echo
if [ "${HTTPS_DONE:-0}" = "1" ]; then
  say "ALL DONE. Your site is live"
  echo "  Site:    https://www.$DOMAIN"
  echo "  Studio:  https://www.$DOMAIN/studio"
else
  say "The site is running, but HTTPS is not switched on yet"
  echo "  This usually means the domain does not point to this server yet (Namecheap DNS can take time)."
  echo "  When 'nslookup $DOMAIN' on your PC shows this server's IP, run this script again."
  echo "  Until then the site is at http://www.$DOMAIN"
fi
echo "  Secret Django admin address: /$(grep '^ADMIN_URL=' "$BACKEND/.env" | cut -d= -f2)"
if grep -q '^EMAIL_HOST=$' "$BACKEND/.env"; then
  echo "  Email is not set up yet: enquiry emails are only written to the log until you add SMTP details (see the guide)."
fi
