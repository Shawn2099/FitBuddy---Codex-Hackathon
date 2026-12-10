"""My day screen: Stitch day.html -> src/templates/day.tpl"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from stitch_lib import *  # noqa: E402,F403


FUTURE_CARD = """<section aria-label="Future you" class="bg-surface-container-lowest rounded-xl border-2 border-secondary-container border-b-4 p-4 flex items-center gap-3">
<div class="w-12 h-12 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-[28px]" data-icon="auto_awesome" style="font-variation-settings: 'FILL' 1;">auto_awesome</span>
</div>
<div class="min-w-0 flex-1">
<div class="font-title-md text-title-md text-on-surface">Future you</div>
<div class="font-body-md text-body-md text-on-surface-variant">See you after 90 days of streak</div>
</div>
<a class="h-10 px-4 rounded-xl bg-secondary-container text-on-secondary font-label-lg text-label-lg border-b-4 border-secondary flex items-center active:translate-y-0.5 active:border-b-0 transition-all duration-150" data-future="" href="#/future">See</a>
</section>
"""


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
    # "Future you" entry card (-> #/future, src/screens/future.js) sits right below the verdict card.
    verdict_slot = s.find(string="{{{verdict}}}")
    verdict_slot.insert_after(BeautifulSoup(FUTURE_CARD, "html.parser"))
    root.append("{{{tabbar}}}")
    save(root, "day")
