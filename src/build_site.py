#!/usr/bin/env python3
"""Build the public website for thuragirl.com into site/public/.

The landing page source lives in web/ (also served on the GitHub Pages test site at /web/).
This copies it to site/public/ and adds the files a real domain needs: security headers,
robots.txt, sitemap.xml and a 404 page. The security policy below names the Meta and TikTok
pixel hosts; web/consent.js only loads them after the visitor allows ad cookies. site/functions/ holds the early-access API.

Cloudflare Pages settings: root directory `site`, build command empty, output directory `public`.
Run from the repo root:  python3 src/build_site.py
"""
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB, OUT = ROOT / "web", ROOT / "site" / "public"
DOMAIN = "https://thuragirl.com"

HEADERS = """/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com https://connect.facebook.net https://analytics.tiktok.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://www.facebook.com https://analytics.tiktok.com; font-src 'self'; connect-src 'self' https://cloudflareinsights.com https://www.facebook.com https://connect.facebook.net https://analytics.tiktok.com https://*.tiktokw.us; frame-src https://www.facebook.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://www.facebook.com; object-src 'none'; upgrade-insecure-requests

/fonts/*
  Cache-Control: public, max-age=31536000, immutable
  Access-Control-Allow-Origin: *

/img/*
  Cache-Control: public, max-age=604800

/og.jpg
  Cache-Control: public, max-age=86400
"""

ROBOTS = f"""User-agent: *
Allow: /

Sitemap: {DOMAIN}/sitemap.xml
"""

SITEMAP = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>{DOMAIN}/</loc></url>
  <url><loc>{DOMAIN}/support/</loc></url>
  <url><loc>{DOMAIN}/about/</loc></url>
  <url><loc>{DOMAIN}/press/</loc></url>
  <url><loc>{DOMAIN}/privacy/</loc></url>
</urlset>
"""

# The not-found page uses the same design as the rest of the site; its source is src/404.html.
NOT_FOUND = (ROOT / "src" / "404.html").read_text()


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(WEB, OUT)
    (OUT / "_headers").write_text(HEADERS)
    (OUT / "robots.txt").write_text(ROBOTS)
    (OUT / "sitemap.xml").write_text(SITEMAP)
    (OUT / "404.html").write_text(NOT_FOUND)
    n = sum(1 for p in OUT.rglob("*") if p.is_file())
    print(f"site/public: {n} files")


if __name__ == "__main__":
    main()
