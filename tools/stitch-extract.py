"""Extract Stitch screen bodies into src/templates/*.html with images downloaded to public/stitch/.

Usage: python3 tools/stitch-extract.py   (re-run after re-exporting designs from Stitch)
Then run tools/stitch-annotate.py to add {{placeholders}} and data-* hooks into src/templates/.
"""
import re, sys, pathlib, urllib.request, hashlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "design" / "stitch"
OUT = ROOT / "design" / "stitch" / "extracted"
IMG = ROOT / "public" / "stitch"
MAP = {
    "02-onboarding": "onboarding-selfie",
    "03-onboarding_goal": "onboarding-goal",
    "04-setup": "setup-home",
    "05-workout": "workout-home",
    "06-summary": "summary",
    "07-map": "map",
    "08-profile": "profile",
    "10-settings": "settings",
    "11-permission": "help",
    "12-home_today": "today",
    "13-onboarding_about": "onboarding-about",
    "14-desk_setup": "setup-desk",
    "15-desk_workout": "workout-desk",
    "16-floating_buddy": "floating",
    "17-quick_log": "quicklog",
    "19-daily_summary": "day",
}
OUT.mkdir(parents=True, exist_ok=True)
IMG.mkdir(parents=True, exist_ok=True)
styles = []
only = sys.argv[1:]
for stem, name in MAP.items():
    if only and name not in only:
        continue
    html = (SRC / f"{stem}.html").read_text()
    for m in re.finditer(r"<style[^>]*>(.*?)</style>", html, re.S):
        css = re.sub(r"(?<![\w-])body\s*\{[^}]*\}", "", m.group(1)).strip()
        if css:
            styles.append(f"/* {name} */\n{css}")
    body = re.search(r"<body([^>]*)>(.*)</body>", html, re.S)
    body_attrs, inner = body.group(1), body.group(2)
    inner = re.sub(r"<script.*?</script>", "", inner, flags=re.S)
    inner = re.sub(r"<!--.*?-->", "", inner, flags=re.S)
    def fetch(m):
        url = m.group(0)
        fn = f"{name}-{hashlib.sha1(url.encode()).hexdigest()[:8]}.jpg"
        dest = IMG / fn
        if not dest.exists():
            urllib.request.urlretrieve(url, dest)
        return f"/stitch/{fn}"
    inner = re.sub(r"https://lh3\.googleusercontent\.com/[^\"' )]+", fetch, inner)
    cls = re.search(r'class="([^"]*)"', body_attrs)
    wrapper_cls = cls.group(1) if cls else ""
    (OUT / f"{name}.html").write_text(f'<div class="stitch-root {wrapper_cls}">\n{inner.strip()}\n</div>\n')
    print(f"{name}: {len(inner)} chars")
if not only:  # a partial run must not drop the other screens' CSS
    (ROOT / "src" / "stitch-extra.css").write_text("/* Custom CSS from Stitch screens */\n" + "\n\n".join(styles) + "\n")
