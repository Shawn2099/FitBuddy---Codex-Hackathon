import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from stitch_lib import *  # noqa: E402,F403


def run():
    s = load("floating")
    win = s.select_one("#desk-buddy-window")
    del win["id"]
    win["data-float-root"] = ""
    win["class"] = [c for c in win["class"] if c not in ("fixed", "bottom-6", "right-6", "z-50", "w-[288px]", "animate-pop-in")] + ["w-full", "h-full"]
    settext(T(win, "52 min"), "{{minutes}} min")
    img = win.find("img")
    img["src"] = "{{photo}}"
    img["alt"] = "Your buddy"
    del img["data-alt"]
    img.parent["data-buddy-head"] = ""
    row = win.select_one("#quick-log-row")
    del row["id"]
    ids = ["water", "chai", "snack", "fruit", "meal", "walk"]
    for b, i in zip(win.select(".quick-log-btn"), ids):
        del b["data-log"]
        b["data-float-log"] = i
        b["aria-label"] = f"Log {i}"
    sb = win.select_one("#speech-bubble")
    del sb["id"]
    p = sb.find("p")
    del p["id"]
    p["data-bubble-text"] = ""
    settext(p, "{{bubble}}")
    st = win.select_one("#btn-start")
    del st["id"]
    st["data-float-start"] = ""
    lt = win.select_one("#btn-later")
    del lt["id"]
    lt["data-float-later"] = ""
    save(win, "floating")
