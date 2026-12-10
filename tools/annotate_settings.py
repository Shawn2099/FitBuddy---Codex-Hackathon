"""Settings screen: Stitch settings.html -> src/templates/settings.tpl."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from stitch_lib import *  # noqa: E402,F403


def run():
    s = load("settings")
    root = s.div
    strip_attrs(root, "onclick", "id")
    back = s.find("button", attrs={"aria-label": "Back"})
    back["data-back"] = ""

    # toggles: Stitch only shows the on state; off = grey track, knob left
    for sw, key in zip(s.select("button.toggle-btn"), ("voice", "sound", "vibration", "nudges")):
        off = frag(str(sw)).button
        off["class"] = [c for c in off["class"] if c not in ("bg-primary", "border-primary-dim", "justify-end")] + [
            "bg-surface-container-highest", "border-outline-variant", "justify-start"]
        sel(sw, frag(str(sw)).button, off, f"{{{{{key}}}}}")
        sw["data-toggle"] = key
        sw["aria-label"] = T(up(sw, 2), "x", exact=False) if False else None
        del sw["aria-label"]
        sw["aria-checked"] = "{{%s}}" % key
    # extra row: buddy in the notification shade (a copy of the Move nudges row)
    row = up(T(s, "Move nudges"), 3)
    new = frag(str(row)).div
    for el in new.find_all(True):
        for a, v in list(el.attrs.items()):
            if isinstance(v, str) and "nudges" in v:
                el[a] = v.replace("nudges", "buddyNotify")
    settext(T(new, "Move nudges"), "Buddy in notifications")
    settext(new.select("span.text-xs")[0], "Log water or a snack from your notification bar")
    settext(T(new, "notifications_active"), "pets")
    row.insert_after(new)
    # extra row: the buddy calls you (Web Push): toggle + time picker + demo link
    call = frag(str(new)).div
    for el in call.find_all(True):
        for a, v in list(el.attrs.items()):
            if isinstance(v, str) and "buddyNotify" in v:
                el[a] = v.replace("buddyNotify", "buddyCall")
    settext(T(call, "Buddy in notifications"), "Buddy call")
    settext(T(call, "Log water or a snack from your notification bar"), "Buddy rings you for a check-in")
    settext(T(call, "pets"), "call")
    extra = frag(
        '<div class="px-4 pb-4 flex items-center gap-3" data-call-extra="">'
        '<input type="time" value="{{callTime}}" data-call-time="" aria-label="Call time" '
        'class="font-body font-bold text-base text-on-surface bg-surface-container-low border-2 border-outline-variant rounded-xl px-3 py-2"/>'
        '<button type="button" data-call-test="" class="font-body font-bold text-sm text-primary underline">Ring me in 5 seconds</button>'
        '</div>').div
    new.insert_after(call)
    call.insert_after(extra)
    # language
    langs = s.select("button.lang-opt")
    on_b, off_b = frag(str(langs[1])).button, frag(str(langs[0])).button
    for b, key in zip(langs, ("english", "manglish", "malayalam")):
        sel(b, on_b, off_b, "{{%s}}" % key)
        b["data-lang"] = key
    # goal
    settext(T(s, "2 min"), "{{goal}} min")
    pill = T(s, "{{goal}} min", exact=False)
    pill["data-goal-pill"] = ""
    up(pill, 2)["data-goal"] = ""
    # nudge subtitle keeps Stitch layout but real wording
    settext(T(s, "After 1 hour sitting: 10 squats?"), "After 50 min sitting: 1-min desk snack?")
    reset = T(s, "Reset buddy")
    reset["data-reset"] = ""
    save(root, "settings")
