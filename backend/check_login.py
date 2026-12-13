import getpass, json, urllib.request, urllib.error, http.cookiejar

base = "http://127.0.0.1:8000"
jar = http.cookiejar.CookieJar()
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
get = lambda p: json.load(op.open(base + p))

print("me before :", get("/api/auth/me/"))
print("cookies   :", [(c.name, "secure" if c.secure else "plain") for c in jar])
tok = next(c.value for c in jar if c.name == "csrftoken")
body = json.dumps({"username": input("username: "), "password": getpass.getpass("password: ")}).encode()
req = urllib.request.Request(base + "/api/auth/login/", body,
      {"Content-Type": "application/json", "X-CSRFToken": tok, "Referer": base + "/"})
try:
    print("login     :", json.load(op.open(req)).get("authenticated"))
except urllib.error.HTTPError as e:
    raise SystemExit(f"login failed {e.code}: {e.read()[:300]}")
print("cookies   :", [(c.name, "secure" if c.secure else "plain") for c in jar])
print("me after  :", get("/api/auth/me/"))