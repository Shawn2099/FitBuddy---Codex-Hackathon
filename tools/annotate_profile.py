"""Profile screen: Stitch profile.html -> src/templates/profile.tpl."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from stitch_lib import *  # noqa: E402,F403

PARTNER_CARD = """<section class="bg-surface-container-lowest rounded-[20px] p-5 border-2 border-surface-variant border-b-4 space-y-3" data-partner-card="">
<div class="flex items-center gap-3">
<div class="w-11 h-11 rounded-2xl bg-secondary-container/60 text-secondary flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl" style="font-variation-settings: 'FILL' 1;">group</span>
</div>
<div class="flex-1">
<h2 class="text-lg font-extrabold font-headline text-on-surface leading-tight">Accountability partner</h2>
<p class="text-xs font-semibold text-on-surface-variant">A friend sees your streak and promises, and can nudge you. No app needed.</p>
</div>
</div>
<!--unless:partnerOn--><button class="w-full h-12 rounded-xl bg-primary text-on-primary font-extrabold border-b-4 border-primary-dim flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-partner-invite="" type="button"><span class="material-symbols-outlined">person_add</span>Invite a friend</button><!--/unless:partnerOn-->
<!--if:partnerOn--><p class="text-sm font-bold text-on-surface" data-partner-status="">{{partnerStatus}}</p>
<div class="grid grid-cols-2 gap-2.5">
<button class="h-11 rounded-xl bg-primary text-on-primary font-extrabold border-b-4 border-primary-dim flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-partner-share="" type="button"><span class="material-symbols-outlined">ios_share</span>Share link</button>
<button class="h-11 rounded-xl bg-surface-container-lowest text-primary font-extrabold border-2 border-outline-variant border-b-4 flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-partner-copy="" type="button"><span class="material-symbols-outlined">content_copy</span>Copy</button>
</div>
<!--if:notes--><ul class="space-y-2" data-partner-notes="">
<!--each:notes--><li class="flex items-start gap-2.5 bg-surface-container-low rounded-xl px-3 py-2"><span class="text-lg leading-6">{{emoji}}</span><div class="flex-1 text-sm font-semibold text-on-surface leading-snug">{{line}}<span class="block text-xs font-medium text-on-surface-variant">{{ago}}</span></div></li><!--/each:notes-->
</ul><!--/if:notes-->
<button class="w-full h-10 rounded-xl text-sm font-bold text-on-surface-variant active:translate-y-0.5 transition-all duration-150" data-partner-stop="" type="button">Stop sharing</button><!--/if:partnerOn-->
</section>"""


def run():
    s = load("profile")
    root = s.div
    strip_attrs(root, "onclick")
    header = s.header
    header.nav.decompose()
    # stat pills like topBar
    pills = header.select_one("div.hidden")
    pills["class"] = [c for c in pills["class"] if c not in ("hidden", "sm:flex")] + ["flex"]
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
    badges_section = grid.find_parent("section")
    badges_section.insert_before(frag(PARTNER_CARD))
    save(root, "profile")
