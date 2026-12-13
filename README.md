# kingsleycodes.com

Portfolio, blog, products page and **Studio** admin dashboard.
Django (API, auth, SEO, analytics) serves a React app that you build locally, so on the server there is one process to run and no Node.

```
backend/    Django project: core (site content), blog, leads, analytics, accounts (login)
frontend/   React 19, Vite, Tailwind CSS 4, GSAP, Lenis. `npm run build` writes into backend/frontend_dist
```

## Run it on your Windows machine

You need Python 3.12+ and Node 20.19+ (or 22+).

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env          # then set DEBUG=True and any SECRET_KEY text
python manage.py makemigrations core blog leads analytics
python manage.py migrate
python manage.py seed_content   # starter services, projects, product, FAQs, settings
python manage.py createsuperuser

cd ..\frontend
npm install
npm run build                   # builds straight into backend/frontend_dist

cd ..\backend
python manage.py runserver      # open http://127.0.0.1:8000
```

Studio is at **/studio**. Only active superusers can sign in. Commit the generated `migrations/` files and `backend/frontend_dist/` to GitHub.

Optional hot reload while designing: run `python manage.py runserver` in one terminal and `npm run dev` in `frontend/`, then open http://localhost:5173 (it proxies the API).

## Deploy on the VPS (Ubuntu 24.04, 2 vCPU, 2 GB)

DNS: point `kingsleycodes.com` and `www` A records at the VPS IP.

```bash
apt update && apt install -y python3-venv python3-dev nginx postgresql certbot python3-certbot-nginx git
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile   # protects a 2 GB box
echo '/swapfile none swap sw 0 0' >> /etc/fstab

sudo -u postgres psql -c "CREATE USER kc WITH PASSWORD 'choose-a-strong-one';"
sudo -u postgres psql -c "CREATE DATABASE kingsleycodes OWNER kc;"

mkdir -p /var/www && cd /var/www && git clone <your-repo-url> kingsleycodes
cd kingsleycodes && python3 -m venv venv && source venv/bin/activate
cp backend/.env.example backend/.env && nano backend/.env   # DEBUG=False, SECRET_KEY, DB_*, ADMIN_URL, email
cd backend && pip install -r requirements.txt
python manage.py migrate && python manage.py collectstatic --noinput
python manage.py seed_content && python manage.py createsuperuser
mkdir -p media .cache && chown -R www-data:www-data media .cache

cp deploy/gunicorn-kingsleycodes.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now gunicorn-kingsleycodes
cp deploy/kc_proxy.conf /etc/nginx/kc_proxy.conf
cp deploy/nginx-kingsleycodes.conf /etc/nginx/sites-available/kingsleycodes
ln -s /etc/nginx/sites-available/kingsleycodes /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d kingsleycodes.com -d www.kingsleycodes.com
```

After HTTPS works, set `SECURE_SSL_REDIRECT=True` and `SECURE_HSTS_SECONDS=31536000` in `.env`, then restart.
Later updates: build locally, `git push`, then on the VPS `git pull && bash backend/deploy/deploy.sh`.

Your other sites (CHW UK and HenZion) can share the same Nginx and PostgreSQL with their own gunicorn services and sockets.

## Day-to-day

| Task | Where |
| --- | --- |
| Write and publish blog posts (Markdown, live preview, schedule, SEO preview) | Studio, Blog |
| Edit hero text, about story, photos, CV, links, availability badge, years of experience | Studio, Site content |
| Add projects, products, services, FAQs, testimonials | Studio, matching section |
| Read enquiries and waitlist sign-ups | Studio, Enquiries |
| See visitors, sources, markets, funnel, Core Web Vitals | Studio, Overview |
| Fallback admin | `/<ADMIN_URL>` from `.env` |

## Things to check once it is live

1. Replace placeholders: upload your photo, and project screenshots (project cards show a designed placeholder until then).
2. Tech tags for the two Abram Associates sites are empty on purpose. Fill them in.
3. `communityofhashem.co.uk` was showing a Namecheap parking page when this was built. Its project is set to "In development"; switch it to "Live" once the site is up.
4. Submit `https://www.kingsleycodes.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools.
5. Run PageSpeed Insights on the home page (mobile) and send the report if anything is under 90.
6. Country statistics need Cloudflare in front of the site or a free MaxMind GeoLite2 database (`GEOIP_DB_PATH`, `pip install geoip2`). The "Markets" panel works without either.
7. Email: set `EMAIL_HOST*` in `.env` (a transactional provider such as Brevo or Resend works well) or contact emails only print to the log.

## Privacy and security notes

- Analytics set no cookies and store no IP addresses. Visitors are counted with a hash that changes daily. Do Not Track and Global Privacy Control are respected, and your own signed-in visits are never counted.
- Studio login: superusers only, 6 failed attempts per IP or username locks it for 15 minutes, Nginx rate limits the login URL, sessions last 24 hours, CSRF protection is on.
- Uploaded images are validated, resized and converted to WebP. Blog HTML is sanitised.
- A Content-Security-Policy is sent with every page. If you add a third-party script (Calendly embed, Google Analytics), allow it with `CSP_SCRIPT_SRC`, `CSP_FRAME_SRC` or `CSP_CONNECT_SRC` in `.env`.
