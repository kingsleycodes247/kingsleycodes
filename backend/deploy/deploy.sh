#!/usr/bin/env bash
# Run on the VPS after `git pull`:  bash backend/deploy/deploy.sh
set -euo pipefail
cd /var/www/kingsleycodes/backend
source ../venv/bin/activate
pip install -r requirements.txt
python manage.py migrate --noinput
python manage.py collectstatic --noinput
sudo chown -R www-data:www-data media .cache
sudo systemctl restart gunicorn-kingsleycodes
echo "Deployed."
