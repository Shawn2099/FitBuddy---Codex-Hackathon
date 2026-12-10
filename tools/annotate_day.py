"""My day screen: Stitch day.html -> src/templates/day.tpl"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from stitch_lib import *  # noqa: E402,F403


def run():
    s = load("day")
    root = s.div
    inner = kids(root)[0]
    inner["class"] = [("pb-28" if c == "pb-8" else c) for c in inner["class"]]
    close = s.select_one('button[aria-label="Close summary"]')
    close["data-close"] = ""
    close["aria-label"] = "Close"
    settext(T(s, "Wed, 10 Dec"), "{{date}}")
    img = s.find("img")
    img["src"] = "{{photo}}"
    img["alt"] = "Your buddy"
    del img["data-alt"]
    img.parent["data-buddy-head"] = ""
    wrap(up(T(s, "workspace_premium", 0)), "if", "crown")
    settext(T(s, "Solid work today, macha! Zero guilt, full vibes."), "{{message}}")
    settext(T(s, "XP +240 today"), "XP +{{xp}} today")
    chips = s.select_one("section").select(".rounded-full.inline-flex, .inline-flex.rounded-full")
    settext(T(chips[1], "6"), "{{streak}}")
    # stats
    sec = s.select_one('section[aria-label="Daily stats"]')
    vals = sec.select("div.font-title-md")
    for v, key in zip(vals, ["{{sat}}", "{{breaks}}", "{{reps}}", "{{water}}/8", "{{chai}}", "{{snacks}}", "Fruit {{fruit}}"]):
        settext(v, key)
    bar = sec.select_one('div[style*="width"]')
    bar["style"] = "width: {{waterPct}}%;"
    settext(T(s, "Banana or guava—nice!"), "{{fruitNote}}")
    wrap(T(sec, "check_circle"), "if", "fruitDone")
    # timeline
    track = s.select_one("div.h-2\\.5.bg-surface-container.rounded-full.border.relative")
    markers = kids(track)
    m = markers[0]
    m["style"] = "left: {{pct}}%;"
    m["class"] = [c for c in m["class"] if not c.startswith("left-[")]
    m["title"] = "{{title}}"
    circle = kids(m)[0]
    circle["class"] = [c for c in circle["class"] if c not in ("bg-primary-container", "text-on-primary")] + ["{{bg}}", "{{fg}}"]
    circle["class"] = " ".join(circle["class"])
    ic = circle.find("span")
    ic["data-icon"] = "{{icon}}"
    settext(ic, "{{icon}}")
    each(m, "timeline")
    labels = up(T(s, "9 AM")).find_all("span", recursive=False)
    settext(labels[0], "8 AM")
    settext(labels[1], "2 PM")
    labels[2].decompose()
    settext(T(s, "7 PM"), "8 PM")
    settext(T(s, "Tomorrow: 2 waters before 3 PM. Your neck loved the 11 AM snack.", exact=False), "{{insight}}")
    # footer buttons
    btns = s.find("footer").find_all("button")
    btns[0]["data-close"] = ""
    btns[1]["data-share"] = ""
    settext(T(s, "Share my day"), "Share my day")
    # Buddy's verdict card (src/templates/verdict.tpl, rendered by src/screens/day.js) goes right under the header.
    s.find("header").insert_after("{{{verdict}}}")
    root.append("{{{tabbar}}}")
    save(root, "day")
