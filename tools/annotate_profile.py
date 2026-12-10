"""Profile screen: Stitch profile.html -> src/templates/profile.tpl."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from stitch_lib import *  # noqa: E402,F403

# The accountability partner card moved to the Buddy tab (src/templates/buddy.tpl).


def run():
    s = load("profile")
    root = s.div
    strip_attrs(root, "onclick")
    header = s.header
    header.nav.decompose()
    # stat pills like topBar
    pills = header.select_one("div.hidden")
    pills["class"] = [c for c in pills["class"] if c not in ("hidden", "sm:flex")] + ["flex"]
    # Keep the pill on one line at 360px: tighter gaps and padding, no wrapping.
    pills["class"] = [{"gap-2": "gap-1.5", "text-sm": "text-[13px]", "px-3": "px-2.5"}.get(c, c) for c in pills["class"]] + ["whitespace-nowrap"]
    pills.parent["class"] = [("gap-2" if c == "gap-3" else c) for c in pills.parent["class"]]
    for sp, v in zip(pills.find_all("span"), ("{{streak}}🔥", "{{xp}}💎", "{{hearts}}❤️")):
        settext(sp, v)
    btn = header.find("button")
    btn.name = "a"
    btn["href"] = "#/settings"
    btn["data-settings"] = ""
    btn.attrs.pop("type", None)
    nav = s.select_one("nav.md\\:hidden")
    nav.replace_with("{{{tabbar}}}")

    # identity
    img = s.find("img")
    img["src"] = "{{photo}}"
    img["alt"] = "Your buddy"
    del img["data-alt"]
    img.parent["data-buddy-head"] = ""
    settext(T(s, "LVL 4"), "LVL {{level}}")
    settext(T(s, "Shawn"), "{{name}}")
    settext(T(s, "Level 4 · Joined Dec 2026"), "Level {{level}} · Joined {{joined}}")

    # stats
    settext(T(s, "6 day"), "{{streak}} day")
    settext(T(s, "1,240"), "{{xp}}")
    settext(T(s, "Gold"), "{{level}}")
    settext(T(s, "league"), "level")
    settext(T(s, "312"), "{{totalReps}}")

    # chart
    form = T(s, "Form 92%", exact=False)
    form.find(string=lambda x: "Form" in x).replace_with("Form {{form}}%")
    wrap(form, "if", "form")
    svg = s.find("svg")
    svg.polyline["points"] = "{{line}}"
    circles = svg.find_all("circle")
    c = circles[0]
    c["cx"], c["cy"] = "{{x}}", "{{y}}"
    each(c, "dots")
    cols = [up(b) for b in s.select("div.h-\\[45\\%\\]")]
    col = cols[0]
    bar = col.div
    bar_on = frag(str(s.select_one("div.h-\\[85\\%\\]"))).div
    bar["class"] = [c for c in bar["class"] if not c.startswith("h-[")]
    bar["style"] = "height:{{h}}%"
    bar["title"] = "{{reps}} reps"
    lab = col.span
    lab_on = frag(str(s.select_one("span.text-primary.text-xs"))).span
    off_bar, off_lab = frag(str(bar)).div, frag(str(lab)).span
    on_bar = frag(str(bar)).div
    on_bar["class"] = bar_on["class"][:-1] if False else [c for c in bar_on["class"] if not c.startswith("h-[")]
    # on = highlighted (today): solid primary; off = bar/85
    sel(bar, on_bar, off_bar, "{{today}}")
    sel(lab, lab_on, off_lab, "{{today}}")
    settext(lab, "{{label}}")
    bar.attrs.pop("data-sel", None)
    col["data-sel"] = "{{today}}"
    each(col, "week")
    # Empty week hint, shown only when there are no reps yet.
    chart = svg.find_parent("section")
    chart.append(frag('<!--if:noReps--><p class="text-sm font-semibold text-on-surface-variant text-center mt-3">No reps yet. One desk snack and your first bar grows, eda!</p><!--/if:noReps-->'))

    # badges
    settext(T(s, "3 of 4 earned"), "{{earnedCount}} of {{badgeCount}} earned")
    grid = s.select_one("div.grid-cols-4")
    cards = kids(grid)
    on_card, off_card = frag(str(cards[0])).div, frag(str(cards[3])).div
    card = cards[0]
    sel(card, on_card, off_card, "{{earned}}")
    card["title"] = "{{hint}}"
    icon(card.find_all("span")[0], "{{icon}}")
    settext(card.find_all("span")[1], "{{label}}")
    each(card, "badges")
    save(root, "profile")
