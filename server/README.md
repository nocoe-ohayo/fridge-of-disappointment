# Fridge global disappointment API (candidate)

Small opt-in service, Python 3.10+ and SQLite, no dependencies. It receives a random per-challenge event UUID and integer disappointment score (basis points 0–10000 only). It stores no account, pantry, dish name, device identity or raw IP. Request source is used temporarily in memory for rate limiting; reverse proxy/access logs must also be disabled for the API if this privacy promise is used. Public stats are opt-in submissions, **not a verified global competition or all app users**; client scores are self-reported and can be manipulated, so no prize or public leaderboard should rely on them.

## Local
```sh
python3 -m unittest -v test_server
FRIDGE_DB=./data/global.sqlite3 FRIDGE_PORT=8787 python3 server.py
curl http://127.0.0.1:8787/healthz
curl http://127.0.0.1:8787/v1/global
```
A fresh database returns zero submissions and no average. No fake initial values. POST /v1/challenge accepts exactly {"eventId":"UUID v4","scoreBasisPoints":integer}. Retry same event and score is idempotent; conflicting event rejected.

## VPS deployment (not yet performed)
Choose an unused localhost port and existing reverse proxy/HTTPS hostname. Back up VPS and identify running services first. Do not replace or reconfigure another app. Use a dedicated unprivileged service account and persistent directory writable only by it. Bind 127.0.0.1, keep the port closed to WAN. Reverse proxy only the API hostname or a dedicated virtual host, forward X-Real-IP from the trusted proxy, disable access logging, terminate TLS with your own valid certificate. Set FRIDGE_TRUST_PROXY=1 only when a trusted local proxy overwrites X-Real-IP; never trust arbitrary client headers. Keep the system and proxy patched; back up SQLite using its backup API or a consistent stopped snapshot. 
Sample proxy snippet (merge into existing config, do not overwrite it):
```nginx
location / {
    proxy_pass http://127.0.0.1:8787;
    proxy_set_header X-Real-IP $remote_addr;
    access_log off;
    client_max_body_size 1k;
}
```
The app accepts an explicitly configured HTTPS origin. It never sends until an actual scored challenge exists, a user explicitly opts in, and presses Submit. Aggregate reads are user-triggered. No API deployment, DNS change, credentials, or public release has been performed.

The optional `trend` response is seven UTC calendar days (including today) of actual opt-in challenge events. Each daily result is an aggregate; days with fewer than five submissions report null count and mean, explicitly not zero. Older servers without this field remain readable. Location is not collected, so no geographic community heatmap is possible. The existing cuisine atlas denotes recipe origins, not user locations.
