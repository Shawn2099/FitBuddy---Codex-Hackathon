"""Helpers for turning Stitch HTML into live templates. Used by tools/stitch-annotate.py and tools/annotate_*.py."""
import pathlib, re
from bs4 import BeautifulSoup, Comment, Tag

ROOT = pathlib.Path(__file__).resolve().parent.parent
EX = ROOT / "design" / "stitch" / "extracted"
OUT = ROOT / "src" / "templates"
OUT.mkdir(parents=True, exist_ok=True)


def load(name):
    return BeautifulSoup((EX / f"{name}.html").read_text(), "html.parser")


def frag(markup):
    return BeautifulSoup(markup, "html.parser")


def save(node, name):
    out = str(node)
    out = re.sub(r"\n\s*\n+", "\n", out)
    (OUT / f"{name}.tpl").write_text(out.strip() + "\n")
    leftovers = [w for w in ("onclick=", "Shawn", "1,240", "52 min") if w in out]
    print(f"{name}: {len(out)} chars", f"LEFTOVER {leftovers}" if leftovers else "")


def T(root, text, n=0, exact=True):
    """nth element whose own text equals (or contains) text."""
    hits = []
    for s in root.find_all(string=True):
        if isinstance(s, Comment):
            continue
        t = s.strip()
        if (t == text) if exact else (text in t):
            hits.append(s.parent)
    if len(hits) <= n:
        raise LookupError(f"text not found: {text!r} #{n}")
    return hits[n]


def up(el, n=1):
    for _ in range(n):
        el = el.parent
    return el


def kids(el):
    return [c for c in el.children if isinstance(c, Tag)]


def settext(el, value):
    el.clear()
    el.append(value)


def each(item, name, keep_siblings=False):
    """Make item a repeated block; drop its demo siblings."""
    if not keep_siblings:
        for sib in kids(item.parent):
            if sib is not item:
                sib.decompose()
    item.insert_before(Comment(f"each:{name}"))
    item.insert_after(Comment(f"/each:{name}"))
    return item


def wrap(el, kind, path):
    el.insert_before(Comment(f"{kind}:{path}"))
    el.insert_after(Comment(f"/{kind}:{path}"))
    return el


def cls(el):
    return " ".join(el.get("class", []))


def sel(target, on, off, flag):
    """target gets on/off class lists (recursively for children whose classes differ)."""
    def rec(t, a, b):
        ca, cb = cls(a), cls(b)
        if ca != cb:
            t["data-on"], t["data-off"] = ca, cb
        for ta, aa, bb in zip(kids(t), kids(a), kids(b)):
            rec(ta, aa, bb)
    on_copy, off_copy = frag(str(on)).find(on.name), frag(str(off)).find(off.name)
    rec(target, on_copy, off_copy)
    target["data-sel"] = flag
    return target


def icon(el, value):
    el["data-icon"] = value
    settext(el, value)


def strip_attrs(root, *names):
    for el in root.find_all(True):
        for n in names:
            if el.has_attr(n):
                del el[n]


