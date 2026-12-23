#!/bin/sh
# Install local-only aggregate service. Does not change firewall, SSH, VPN, proxy or ports.
set -eu
[ "$(id -u)" = 0 ] || { echo "Run as root"; exit 1; }
command -v python3 >/dev/null
command -v systemctl >/dev/null
[ ! -e /opt/fridge-aggregate ] && [ ! -e /etc/systemd/system/fridge-aggregate.service ] && [ ! -e /var/lib/fridge-aggregate ] || { echo 'Existing installation: stop and inspect'; exit 1; }
if ss -ltnH | grep -q ':8787 '; then echo "Port 8787 already in use"; exit 1; fi
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
printf '%s' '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' | base64 -d | gzip -dc > "$tmp"
printf '%s  %s\n' '9f2adfd519c429c07c4e2204ca72c46ab06dae73078455b13f60f60ba89415af' "$tmp" | sha256sum -c -
install -d -m 0755 /opt/fridge-aggregate
install -m 0644 "$tmp" /opt/fridge-aggregate/server.py
cat > /etc/systemd/system/fridge-aggregate.service <<'UNIT'
[Unit]
Description=Fridge of Disappointment anonymous aggregate
After=network.target
[Service]
Type=simple
DynamicUser=yes
StateDirectory=fridge-aggregate
StateDirectoryMode=0700
WorkingDirectory=/opt/fridge-aggregate
Environment=FRIDGE_DB=/var/lib/fridge-aggregate/global.sqlite3
Environment=FRIDGE_HOST=127.0.0.1
Environment=FRIDGE_PORT=8787
ExecStart=/usr/bin/python3 /opt/fridge-aggregate/server.py
Restart=on-failure
RestartSec=3
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
MemoryMax=96M
TasksMax=48
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now fridge-aggregate.service
python3 - <<'HEALTH'
import time, urllib.request,json
for i in range(12):
    try:
        with urllib.request.urlopen('http://127.0.0.1:8787/healthz',timeout=2) as r:
            assert json.load(r)=={'ok':True}
        with urllib.request.urlopen('http://127.0.0.1:8787/v1/global',timeout=2) as r:
            x=json.load(r)
            assert x['submissions']==0 and x['meanDisappointmentPercent'] is None
        print('FRIDGE_INSTALLED_LOCAL_ONLY',x)
        break
    except Exception:
        time.sleep(1)
else:
    raise SystemExit('Health check failed; inspect systemctl status fridge-aggregate')
HEALTH
systemctl is-active fridge-aggregate.service
