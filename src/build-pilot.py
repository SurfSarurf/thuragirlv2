"""Build the same-origin pilot separately from the public demo. Pass an output directory."""
import re
import shutil
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1]).resolve()
if out == root:
    raise SystemExit("Choose a separate pilot output directory")
html = (root / "signup/index.html").read_text(encoding="utf-8")
# The demo restores a local session and loads external fonts. Pilot uses only the server session.
html = re.sub(r'<script\b[^>]*>.*?</script>|<link [^>]*(?:https:|manifest|apple-touch-icon)[^>]*>', '', html, flags=re.S)
if 'id="su"' not in html or '</body>' not in html:
    raise SystemExit("Signup shell missing")
html = html.replace('</body>', '<script type="module" src="/src/pilot.js"></script>\n</body>')
for route in ('', 'signup', 'verify-email', 'forgot-password', 'reset-password', 'invite'):
    (out / route).mkdir(parents=True, exist_ok=True)
    (out / route / 'index.html').write_text(html, encoding='utf-8')
(out / 'src').mkdir(exist_ok=True)
for module in ('pilot.js', 'pilot-plan.js', 'pilot-finance.js'):
    shutil.copy(root / 'src' / module, out / 'src')
shutil.copytree(root / 'assets/fonts', out / 'assets/fonts', dirs_exist_ok=True)
for asset in ('app.css', 'favicon.svg'):
    shutil.copy(root / 'assets' / asset, out / 'assets')
