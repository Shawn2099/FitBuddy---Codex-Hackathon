"""Turn extracted Stitch bodies (design/stitch/extracted) into live templates (src/templates).

Keeps Stitch's markup and classes; only swaps demo values for {{placeholders}} (see src/ui/tpl.js),
turns repeated demo rows into <!--each:list--> blocks, and adds data-* hooks for the screen code.
Selectable things (chips, tabs, toggles) get data-on / data-off class lists taken from Stitch's own
selected and unselected examples; src/ui/tpl.js syncSelected() applies them from data-sel.

Usage: python3 tools/stitch-extract.py && python3 tools/stitch-annotate.py
"""
import importlib, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from stitch_lib import *  # noqa: E402,F403


# ---------------------------------------------------------------- partials: top bar + tab bar (from Today)
def partials():
    s = load("today")
    header = s.header
    stats = kids(kids(header)[1])
    for box, key, emoji in zip(stats, ("streak", "xp", "hearts"), ("🔥", "💎", "❤️")):
        settext(box.span, f"{{{{{key}}}}}{emoji}")
    stats[1]["title"] = "XP · level {{level}}"
    stats[0]["title"] = "Day streak"
    stats[2]["title"] = "Health"
    a = header.find("div")
    a.name = "a"
    a["href"] = "#/today"
    save(header, "topbar")

    nav = s.nav
    links = kids(nav)
    on, off = links[0], links[1]
    item = links[0]
    sel(item, on, off, "{{on}}")
    item["href"] = "{{href}}"
    icon(item.span, "{{icon}}")
    settext(item.find_all("span")[1], "{{label}}")
    each(item, "tabs")
    nav["aria-label"] = "Main"
    save(nav, "tabbar")


# ---------------------------------------------------------------- Today
def today():
    s = load("today")
    root = s.div
    s.header.replace_with("{{{topbar}}}")
    s.nav.replace_with("{{{tabbar}}}")
    strip_attrs(root, "onclick")
    desk, home = s.select_one("#btn-desk"), s.select_one("#btn-home")
    on_c, off_c = frag(str(desk)).button, frag(str(home)).button
    for b, mode in ((desk, "desk"), (home, "home")):
        del b["id"]
        b["data-mode"] = mode
        b["type"] = "button"
        sel(b, on_c, off_c, f"{{{{{mode}On}}}}")
    bubble = T(s, "Sat 52 min, eda. Desk snack?")
    settext(bubble, "{{greeting}}")
    bubble["data-greeting"] = ""
    # buddy (selfie wobble head)
    img = s.find("img")
    img["src"] = "{{photo}}"
    img["alt"] = "Your buddy"
    del img["data-alt"]
    img.parent["data-buddy-head"] = ""
    buddy = up(img, 3)  # column with wobble + body
    buddy["data-buddy"] = ""
    buddy["role"] = "button"
    buddy["tabindex"] = "0"
    buddy["aria-label"] = "Your buddy. Tap to log water, chai or a snack"
    buddy["class"] = buddy.get("class", []) + ["cursor-pointer"]
    hint = frag('<p class="mt-1 ml-1 font-label-md text-label-md text-on-surface-variant">Tap me to log water, chai or a snack</p>')
    buddy.insert_after(hint)
    # sitting ring
    ring = up(T(s, "min sitting"), 3)
    wrap(ring, "if", "deskOn")
    circles = ring.find_all("circle")
    circles[1]["stroke-dashoffset"] = "{{ringOffset}}"
    settext(T(s, "52"), "{{minutes}}")
    # plan card
    settext(T(s, "Your next desk snack · 1 min"), "{{planKicker}}")
    settext(T(s, "Neck Saver"), "{{plan.title}}")
    row = up(T(s, "Neck side tilts"), 2)
    icon(row.find("span"), "{{icon}}")
    settext(T(row, "Neck side tilts"), "{{label}}")
    settext(T(row, "x6 each side"), "x{{target}}")
    each(row, "exercises")
    settext(T(s, "Picked for you: neck pain + 52 min sitting"), "{{plan.reason}}")
    reason_row = up(T(s, "{{plan.reason}}"))
    safety = frag('<!--if:plan.safetyNote--><p class="rounded-lg bg-secondary-fixed px-3.5 py-2.5 font-body-md text-body-md text-on-secondary-fixed-variant">{{plan.safetyNote}}</p><!--/if:plan.safetyNote-->')
    reason_row.insert_after(safety)
    start = T(s, "START DESK SNACK").parent
    start["data-start"] = ""
    start["type"] = "button"
    settext(T(s, "START DESK SNACK"), "{{startLabel}}")
    # today stats
    settext(T(s, "3/8"), "{{water}}/8")
    settext(T(s, "4"), "{{moves}}")
    settext(T(s, "1"), "{{snacks}}")
    stats = up(T(s, "{{snacks}}"), 2)
    accountable = frag("""<section class="grid grid-cols-2 gap-2.5" data-accountable>
<a href="#/call" data-call class="rounded-xl bg-secondary-container text-on-secondary-container border-b-4 border-secondary p-3.5 flex flex-col gap-1.5 active:translate-y-0.5 active:border-b-2 transition-all duration-150"><span class="material-symbols-outlined text-[28px]" style="font-variation-settings: 'FILL' 1;">call</span><span class="font-title-md text-title-md leading-tight">Buddy call</span><span class="font-label-md text-label-md opacity-80">Check in, make a promise</span></a>
<a href="#/snap" data-snap class="rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 p-3.5 flex flex-col gap-1.5 text-on-surface active:translate-y-0.5 active:border-b-2 transition-all duration-150"><span class="material-symbols-outlined text-[28px] text-primary-container" style="font-variation-settings: 'FILL' 1;">photo_camera</span><span class="font-title-md text-title-md leading-tight">Snap meal</span><span class="font-label-md text-label-md text-on-surface-variant">AI counts the calories</span></a>
</section>""")
    tools = frag("""<!--if:deskOn--><section class="grid grid-cols-2 gap-2.5">
<!--if:canFloat--><button type="button" data-float class="h-12 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 font-label-lg text-label-lg text-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150"><span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">picture_in_picture_alt</span>Desk buddy</button><!--/if:canFloat-->
<!--if:canNotify--><button type="button" data-notify class="h-12 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 font-label-lg text-label-lg text-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150"><span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">notifications</span>Nudge me</button><!--/if:canNotify-->
</section><!--/if:deskOn-->""")
    stats.insert_after(tools)
    stats.insert_after(accountable)
    save(root, "today")


# ---------------------------------------------------------------- Quick log overlay
QL_ITEMS = (
    ("water", "water_drop", "Water"),
    ("chai", "local_cafe", "Chai"),
    ("snack", "cookie", "Snack"),
    ("fruit", "nutrition", "Fruit"),
    ("meal", "restaurant", "Meal"),
    ("walk", "directions_walk", "Walk"),
)
QL_PILLS = (("water", "water_drop", "Water", "/8"), ("chai", "local_cafe", "Chai", ""), ("snack", "cookie", "Snacks", ""), ("fruit", "nutrition", "Fruit", ""))


def quicklog():
    """Quick log overlay: header, one row of count pills, six bubbles around the buddy (styles in
    src/styles/quicklog.css, positions set by src/ui/quicklog.js), Stitch's toast banner."""
    s = load("quicklog")
    root = s.div
    root["class"] = "fixed inset-0 z-[60] flex justify-center"
    root["role"] = "dialog"
    root["aria-modal"] = "true"
    root["aria-label"] = "Quick log"
    inner = kids(root)[0]
    inner["class"] = [c for c in inner["class"] if c not in ("bg-surface", "shadow-xl")]
    kids(inner)[0].decompose()  # Stitch's blurred copy of Today; the real Today sits behind
    kids(inner)[0]["data-ql-backdrop"] = ""
    close = s.select_one("#close-btn")
    del close["id"]
    close["data-ql-close"] = ""
    # one tidy row of today's counts
    row = s.select_one("#chip-water").parent
    row["class"] = "ql-pills"
    for c in list(row.children):
        c.extract()
    for key, ic, label, suffix in QL_PILLS:
        row.append(frag(
            f'<div class="ql-pill" style="--tint:{{{{tint.{key}}}}}" title="{label} today">'
            f'<span class="material-symbols-outlined" aria-hidden="true">{ic}</span>'
            f'<span class="ql-pill-n"><span data-count="{key}">{{{{logs.{key}}}}}</span>{suffix}</span></div>'
        ))
    # the ring of bubbles
    ring = s.select_one(".quick-log-btn").parent
    for c in list(ring.children):
        c.extract()
    ring["class"] = "ql-ring"
    ring["data-ql-ring"] = ""
    ring.append(frag(
        '<div class="ql-buddy"><div class="w-24 h-24 rounded-full border-4 border-surface-container-lowest '
        'bg-tertiary-fixed overflow-hidden shadow-md animate-wobble" data-buddy-head=""><img alt="Your buddy" '
        'class="w-full h-full object-cover" src="{{photo}}"/></div>'
        '<div class="ql-buddy-body"><div class="w-6 h-1.5 rounded-full bg-tertiary-fixed-dim mb-1"></div>'
        '<span class="font-label-md text-label-md text-on-primary-container leading-none">FB</span></div></div>'
    ))
    for key, ic, label in QL_ITEMS:
        ring.append(frag(
            f'<button type="button" class="ql-item" aria-label="Log {key}" data-ql-item="{key}" style="--tint:{{{{tint.{key}}}}}">'
            f'<span class="ql-disc"><span class="ql-chip"><span class="material-symbols-outlined" aria-hidden="true">{ic}</span></span>'
            f'<span class="ql-count" data-ql-badge="" hidden=""></span></span>'
            f'<span class="ql-label">{label}</span></button>'
        ))
    banner = s.select_one("#toast-banner")
    del banner["id"]
    banner["data-ql-toast"] = ""
    banner["class"] = banner["class"] + ["invisible"]
    banner["aria-live"] = "polite"
    t = s.select_one("#toast-text")
    del t["id"]
    t["data-ql-toast-text"] = ""
    b = s.select_one("#toast-badge")
    del b["id"]
    b["data-ql-toast-badge"] = ""
    save(root, "quicklog")


# ---------------------------------------------------------------- Onboarding
def back_button(btn):
    btn["data-back"] = ""
    btn["aria-label"] = "Back"


def onboarding():
    # step 1: selfie
    s = load("onboarding-selfie")
    root = s.div
    settext(T(s, "2/3"), "1/3")
    bar = s.header.find("div").find("div").find("div")
    bar["class"] = [c for c in bar["class"] if c != "w-2/3"] + ["w-1/3"]
    cam = T(s, "face").parent  # the round viewfinder
    guide = kids(cam)[1]
    cam["class"] = cam["class"] + ["overflow-hidden"]
    video = frag('<video data-video playsinline muted class="absolute inset-0 h-full w-full scale-x-[-1] object-cover"></video>').video
    kids(cam)[0].insert_after(video)
    guide["data-cam-guide"] = ""
    guide["class"] = guide["class"] + ["relative", "z-10"]
    T(s, "face")["data-cam-guide"] = ""
    msg = T(s, "Align face")
    msg["data-cam-msg"] = ""
    img = s.find("img")
    img["src"] = "{{photo}}"
    img["alt"] = "Buddy preview"
    del img["data-alt"]
    img.parent["data-buddy-head"] = ""
    up(img, 2)["data-preview"] = ""
    snap = T(s, "TAKE SELFIE").parent
    snap["data-snap"] = ""
    settext(T(s, "TAKE SELFIE"), "{{snapLabel}}")
    skip = T(s, "Skip for now")
    skip["data-next"] = ""
    settext(skip, "{{nextLabel}}")
    save(root, "onboarding-selfie")

    # step 2: about your day
    s = load("onboarding-about")
    root = s.div
    back_button(s.header.button)
    segs = kids(kids(s.header)[1])
    segs[-1].decompose()
    bar = kids(s.header)[1]
    bar["aria-valuemax"] = "3"
    settext(T(s, "2/4"), "2/3")
    chips = s.select("#role-chips button")
    on, off = frag(str(chips[0])).button, frag(str(chips[1])).button
    chip = chips[0]
    sel(chip, on, off, "{{on}}")
    del chip["data-role"]
    chip["data-job"] = "{{id}}"
    icon(chip.find("span"), "{{icon}}")
    settext(chip.find_all("span")[1], "{{label}}")
    each(chip, "jobs")
    slider = s.select_one("#sitting-slider")
    del slider["id"]
    slider["data-hours"] = ""
    slider["value"] = "{{hours}}"
    badge = s.select_one("#sitting-badge")
    del badge["id"]
    badge["data-hours-label"] = ""
    settext(badge, "{{hours}} hrs")
    spots = s.select(".ache-hotspot")
    on_btn = next(b for b in spots if "selected" in b["class"])
    off_btn = next(b for b in spots if "selected" not in b["class"])
    part = lambda b, c: b.select_one(f".{c}")
    pairs = {c: (cls(part(on_btn, c)), cls(part(off_btn, c))) for c in ("hotspot-dot", "hotspot-label")}
    inner = (cls(part(on_btn, "hotspot-dot").span), cls(part(off_btn, "hotspot-dot").span))
    ids = {"Eyes": "eyes", "Neck": "neck", "Upper back": "upperBack", "Lower back": "lowerBack", "Wrists": "wrists"}
    for b in spots:
        pid = ids[b["data-ache"]]
        del b["data-ache"]
        b["class"] = [c for c in b["class"] if c != "selected"]
        b["data-pain"] = pid
        b["data-sel"] = f"{{{{pain.{pid}}}}}"
        for c, (a, z) in pairs.items():
            el = part(b, c)
            el["data-on"], el["data-off"] = a, z
        dot = part(b, "hotspot-dot").span
        dot["data-on"], dot["data-off"] = inner
    pills = s.select("#fitness-pills button")
    on, off = frag(str(pills[1])).button, frag(str(pills[0])).button
    pill = pills[0]
    sel(pill, on, off, "{{on}}")
    del pill["data-level"]
    pill["data-level"] = "{{id}}"
    settext(pill, "{{label}}")
    each(pill, "levels")
    nxt = s.footer.button
    nxt["data-next"] = ""
    save(root, "onboarding-about")

    # step 3: goal, name, safety
    s = load("onboarding-goal")
    root = s.div
    back_button(s.header.button)
    img = s.find("img")
    img["src"] = "{{photo}}"
    img["alt"] = "Your buddy"
    del img["data-alt"]
    img.parent["data-buddy-head"] = ""
    settext(T(s, "What's your goal, eda?"), "What's your goal, {{nameOrEda}}?")
    T(s, "What's your goal, {{nameOrEda}}?")["data-goal-q"] = ""
    name = s.select_one("#buddy-name")
    name["value"] = "{{name}}"
    name["placeholder"] = "Your name"
    name["maxlength"] = "24"
    name["autocomplete"] = "given-name"
    name["data-name"] = ""
    cards = s.select("#focus-grid button")
    on = frag(str(next(c for c in cards if "border-primary" in c["class"]))).button
    off = frag(str(next(c for c in cards if "border-primary" not in c["class"]))).button
    card = cards[0]
    sel(card, on, off, "{{on}}")
    del card["data-focus"]
    card["data-goal"] = "{{id}}"
    icon(card.find_all("span", class_="material-symbols-outlined")[1], "{{icon}}")
    settext(card.find_all("span", recursive=False)[-1], "{{label}}")
    each(card, "goals")
    pills = s.select("#goal-pills button")
    on, off = frag(str(pills[0])).button, frag(str(pills[1])).button
    pill = pills[0]
    sel(pill, on, off, "{{on}}")
    pill["data-minutes"] = "{{minutes}}"
    del pill["data-goal"]
    settext(pill, "{{minutes}} min")
    each(pill, "dailies")
    goal_section = up(s.select_one("#goal-pills"))
    goal_section.insert_after(frag("""<section class="mb-6">
<label class="flex items-start gap-3 rounded-2xl bg-surface-container-lowest border-2 border-surface-variant border-b-4 p-4">
<input type="checkbox" data-screen class="mt-1 size-5 shrink-0 accent-[#fe932c]" />
<span class="font-body text-sm text-on-surface"><b class="font-extrabold">Safety check:</b> I have chest pain, dizziness, a heart condition, recent surgery, or I'm pregnant. <span class="text-on-surface-variant">I'll keep things gentle. Please check with a doctor first.</span></span>
</label>
</section>"""))
    go = T(s, "LET'S GO!")
    go["data-finish"] = ""
    save(root, "onboarding-goal")


# ---------------------------------------------------------------- Camera setup (desk + home)
CAMERA = """<video data-video playsinline muted class="absolute inset-0 h-full w-full scale-x-[-1] object-cover"></video>
<canvas data-canvas class="pointer-events-none absolute inset-0 h-full w-full scale-x-[-1]"></canvas>
<div data-msg class="absolute inset-0 flex items-center justify-center gap-2 font-label-lg text-label-lg text-on-surface-variant"><span class="material-symbols-outlined animate-spin">progress_activity</span>Waking up the camera…</div>"""
HINT = """<p data-hint class="mt-2 text-center font-body-md text-body-md text-on-surface-variant">Get into view so I can see you</p>
<button type="button" data-anyway class="mx-auto mt-1 block hidden font-label-lg text-label-lg text-primary underline">Start anyway</button>"""


def live_preview(img):
    """Swap Stitch's sample webcam photo for the live camera + skeleton."""
    box = img.parent
    box["class"] = [c for c in box["class"] if not re.match(r"h-\d+$", c)] + ["relative", "aspect-[4/3]", "overflow-hidden"]
    img.replace_with(frag(CAMERA))
    badge = kids(box)[-1]
    badge["data-found"] = ""
    badge["class"] = badge["class"] + ["hidden", "z-10"]


def setup():
    s = load("setup-desk")
    root = s.div
    back = s.header.button
    back["data-back"] = ""
    imgs = s.find_all("img")
    imgs[0]["alt"] = "Sit facing your laptop at arm's length"
    del imgs[0]["data-alt"]
    live_preview(imgs[1])
    btns = s.select("#energy-selector button")
    on, off = frag(str(btns[1])).button, frag(str(btns[0])).button
    for b in btns:
        sel(b, on, off, "{{energy_%s}}" % b["data-energy"])
    energy = up(s.select_one("#energy-selector"))
    del s.select_one("#energy-selector")["id"]
    energy["data-energy-section"] = ""
    ready = T(s, "START 1-MIN SNACK")
    ready["data-ready"] = ""
    settext(ready, "START 1-MIN SNACK")
    ready.insert_after(frag(HINT))
    energy_markup = str(energy)
    save(root, "setup-desk")

    s = load("setup-home")
    root = s.div
    s.header.button["data-back"] = ""
    imgs = s.find_all("img")
    imgs[0]["alt"] = "Phone on the floor, side-on, about 2 metres away"
    del imgs[0]["data-alt"]
    live_preview(imgs[1])
    s.find_all("section")[-1].insert_after(frag(energy_markup))
    ready = T(s, "I'M READY")
    ready["data-ready"] = ""
    ready.insert_after(frag(HINT))
    save(root, "setup-home")


# ---------------------------------------------------------------- Live workout (desk + home)
OVERLAY = """<div data-overlay-msg class="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
<p data-overlay-text class="rounded-2xl bg-inverse-surface/80 px-5 py-3 font-title-md text-title-md text-inverse-on-surface">Starting camera…</p>
</div>"""
VIDEO = """<video data-video playsinline muted class="absolute inset-0 h-full w-full scale-x-[-1] object-cover"></video>
<canvas data-canvas class="pointer-events-none absolute inset-0 h-full w-full scale-x-[-1] object-cover"></canvas>"""


def buddy_img(img):
    img["src"] = "{{photo}}"
    img["alt"] = "Your buddy"
    if img.has_attr("data-alt"):
        del img["data-alt"]
    img.parent["data-buddy-head"] = ""


def workout():
    # ---- desk (laptop, two columns)
    s = load("workout-desk")
    root = s.div
    root["class"] = "stitch-root bg-background text-on-background min-h-screen flex justify-center p-3 lg:p-6"
    s.main["class"] = "w-full max-w-[1440px] flex flex-col lg:flex-row gap-4 lg:gap-6 lg:h-[calc(100dvh-3rem)]"
    cam = s.find("section")
    cam["class"] = [c for c in cam["class"] if c not in ("w-[65%]", "h-full")] + ["w-full", "aspect-[4/3]", "lg:aspect-auto", "lg:w-[65%]", "lg:h-full"]
    cam.find("img").replace_with(frag(VIDEO))
    cam.find("svg").decompose()
    cam.append(frag(OVERLAY))
    time = T(s, "0:42 left")
    time["data-time"] = ""
    settext(time, "")
    bar = kids(kids(time.parent.parent)[1])[0]
    bar["class"] = [c for c in bar["class"] if not c.startswith("w-[")]
    bar["data-bar"] = ""
    bar["style"] = "width:0%"
    T(s, "close").parent["data-quit"] = ""
    counter = T(s, "SHOULDER SHRUGS 6 / 10")
    counter["data-counter"] = ""
    counter.parent["data-counter-box"] = ""
    settext(counter, "")
    tip = T(s, "Shrug higher, ears to shoulders")
    tip["data-tip"] = ""
    settext(tip, "Get ready…")
    holder = frag('<div class="flex flex-col"></div>').div
    tip.wrap(holder)
    holder.append(frag('<span data-subtip class="font-body-md text-body-md text-on-surface-variant"></span>'))
    mic = s.select_one("#mic-btn")
    del mic["id"]
    mic["data-mic"] = ""
    mic["type"] = "button"
    mic["aria-label"] = "Voice coach"
    for i, hook in (("#mic-icon", "data-mic-icon"), ("#mic-label", "data-mic-label")):
        el = s.select_one(i)
        del el["id"]
        el[hook] = ""
    aside = s.find("aside")
    aside["class"] = [c for c in aside["class"] if c != "w-[35%]"] + ["w-full", "lg:w-[35%]"]
    buddy_img(aside.find("img"))
    say = T(s, "Kidu! Neck feeling lighter?")
    say["data-buddy-say"] = ""
    settext(say, "Ready, {{name}}?")
    sub = T(s, "Keep those shoulders relaxed")
    sub["data-buddy-sub"] = ""
    settext(sub, "{{plan.title}}")
    xp = T(s, "XP +40")
    xp["data-xp"] = ""
    settext(xp, "XP +0")
    # Up-next rows: one partial with Stitch's done / now / next variants.
    done = up(T(s, "Neck side tilts x6"), 2)
    now = up(T(s, "Shoulder shrugs x10"), 2)
    nxt = up(T(s, "Chest opener x5"), 2)
    for row, state in ((done, "done"), (now, "now"), (nxt, "next")):
        label = row.find("span", class_="font-title-md")
        settext(label, "{{label}} x{{target}}")
        if state != "done":
            icon(row.find("span", class_="material-symbols-outlined"), "{{icon}}" if state == "next" else "play_arrow")
        badge = kids(row)[-1]
        settext(badge, {"done": "{{reps}} DONE", "now": "{{reps}} / {{target}}", "next": "NEXT"}[state])
    rows = "".join(f"<!--if:{st}-->{r}<!--/if:{st}-->" for r, st in ((done, "done"), (now, "now"), (nxt, "next")))
    (OUT / "workout-row.tpl").write_text(f"<!--each:rows-->{rows}<!--/each:rows-->\n")
    holder = done.parent
    holder["data-list"] = ""
    holder.clear()
    why = T(s, "Why this snack: neck pain + 52 min sitting")
    settext(why, "{{plan.reason}}")
    pause = T(s, "PAUSE SNACK").parent
    pause["data-finish"] = ""
    pause["type"] = "button"
    icon(pause.find("span"), "flag")
    settext(T(s, "PAUSE SNACK"), "FINISH NOW")
    buttons = frag('<div class="flex flex-col gap-3"></div>').div
    pause.wrap(buttons)
    pause.insert_before(frag("""<button type="button" data-skip class="w-full h-14 rounded-[16px] bg-surface-container-lowest text-on-surface border-2 border-surface-variant border-b-4 font-label-lg text-label-lg uppercase flex items-center justify-center gap-2 active:translate-y-1 active:border-b-2 transition-all duration-150"><span class="material-symbols-outlined text-2xl">skip_next</span><span>Skip this one</span></button>"""))
    save(root, "workout-desk")

    # ---- home (phone, full-screen camera)
    s = load("workout-home")
    root = s.div
    s.find("img").replace_with(frag(VIDEO))
    s.find("svg").decompose()
    s.main.append(frag(OVERLAY))
    T(s, "close").parent["data-quit"] = ""
    time = T(s, "1:24 left")
    time["data-time"] = ""
    settext(time, "")
    bar = kids(time.parent)[0].div
    bar["class"] = [c for c in bar["class"] if not c.startswith("w-[")]
    bar["data-bar"] = ""
    bar["style"] = "width:0%"
    count = T(s, "7")
    count["data-counter-box"] = ""
    count.parent["data-counter-box"] = ""
    del count["data-counter-box"]
    count.contents[0].replace_with(frag('<span data-count>0</span> '))
    target = count.find("span", class_="text-base")
    target["data-target"] = ""
    settext(target, "/ 0")
    label = T(s, "SQUATS")
    label["data-ex-label"] = ""
    settext(label, "")
    hearts = T(s, "4/5 ❤️")
    settext(hearts, "{{hearts}}/5 ❤️")
    xp = T(s, "+70 XP")
    xp["data-xp"] = ""
    settext(xp, "+0 XP")
    buddy_img(s.find("img"))
    say = T(s, "Kidu! Chest up a bit, eda")
    say["data-buddy-say"] = ""
    settext(say, "Ready, {{name}}?")
    h = T(s, "Go lower")
    h["data-tip"] = ""
    settext(h, "Get ready…")
    sub = T(s, "Keep knees behind toes")
    sub["data-subtip"] = ""
    settext(sub, "")
    tip_icon = T(s, "arrow_downward")
    tip_icon["data-tip-icon"] = ""
    icon(tip_icon, "tips_and_updates")
    mic = s.find("button", attrs={"aria-label": "Voice coach listening"})
    mic["aria-label"] = "Voice coach"
    mic["data-mic"] = ""
    kids(mic)[0]["data-mic-ripple"] = ""
    save(root, "workout-home")


def extra_screens():
    """Each tools/annotate_<screen>.py defines run()."""
    for f in sorted(pathlib.Path(__file__).resolve().parent.glob("annotate_*.py")):
        importlib.import_module(f.stem).run()


# partials(): topbar.tpl / tabbar.tpl were hand-edited (labelled stat chips, 5 tabs with data-tab),
# so the generator no longer rewrites them. Edit the templates directly.
# today(): the Today template was hand-simplified (one next-step card, no mode switch), so
# regenerating would bring back the old crowded layout; the generator is no longer run for it.
# workout(): the workout templates were hand-tuned for phones after generation; regenerating
# would bring back the old layout, so the generator is no longer run for them.
setup()
quicklog()
onboarding()
extra_screens()
