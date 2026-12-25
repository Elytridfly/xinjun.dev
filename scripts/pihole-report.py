#!/usr/bin/env python3
"""Sends three daily totals from a Pi-hole (v6 or later) to the website.

Only the totals below leave the house. No domains, devices or addresses are sent.
Needs Python 3 and nothing else. See "Pi-hole panel" in the README for set-up.
"""
import json
import os
import urllib.request

PIHOLE = os.environ.get("PIHOLE_URL", "http://localhost").rstrip("/")
PASSWORD = os.environ.get("PIHOLE_APP_PASSWORD", "")
SITE = os.environ.get("SITE_URL", "https://xinjun.dev").rstrip("/")
TOKEN = os.environ["HOMELAB_TOKEN"]


def call(url, method="GET", body=None, headers=None):
    request = urllib.request.Request(
        url,
        method=method,
        data=None if body is None else json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "User-Agent": "pihole-report", **(headers or {})},
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        content = response.read()
        return json.loads(content) if content else None


def read_totals():
    session = {}
    if PASSWORD:
        sid = call(f"{PIHOLE}/api/auth", "POST", {"password": PASSWORD})["session"]["sid"]
        session = {"X-FTL-SID": sid}
    try:
        summary = call(f"{PIHOLE}/api/stats/summary", headers=session)
    finally:
        if session:
            call(f"{PIHOLE}/api/auth", "DELETE", headers=session)  # Pi-hole allows few sessions at once.
    return {
        "queries": summary["queries"]["total"],
        "blocked": summary["queries"]["blocked"],
        "blocklist": summary["gravity"]["domains_being_blocked"],
    }


if __name__ == "__main__":
    call(f"{SITE}/api/homelab", "POST", read_totals(), {"Authorization": f"Bearer {TOKEN}"})
