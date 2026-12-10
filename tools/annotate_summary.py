"""Summary screen: Stitch summary.html -> src/templates/summary.tpl"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from stitch_lib import *  # noqa: E402,F403


def run():
    s = load("summary")
    root = s.div
    # header chip + headline
    chip = T(s, "WORKOUT COMPLETE")
    icon_el = chip.find("span")
    chip.clear()
    chip.append(icon_el)
    chip.append("{{kicker}}")
    settext(T(s, "LEVEL UP!"), "{{headline}}")
    settext(T(s, "LEVEL 4!"), "{{levelLine}}")
    settext(T(s, "Poli! Adipoli!"), "{{cheer}}")
    # buddy photo
    img = s.find("img")
    img["src"] = "{{photo}}"
    img["alt"] = "Your buddy"
    del img["data-alt"]
    img.parent["data-buddy-head"] = ""
    wrap(up(T(s, "workspace_premium")), "if", "leveledUp")
    wrap(T(s, "{{levelLine}}"), "if", "leveledUp")
    # tiles
    settext(T(s, "+120"), "+{{xpGain}}")
    settext(T(s, "24"), "{{reps}}")
    settext(T(s, "82%"), "{{formScore}}%")
    # streak
    settext(T(s, "6 day streak!"), "{{streak}} day streak!")
    dot = T(s, "M")
    d_on = up(dot)
    d_off = up(T(s, "S", 1))
    on_c, off_c = frag(str(dot)).span, frag(str(T(s, "S", 1))).span
    sel(dot, on_c, off_c, "{{active}}")
    settext(dot, "{{label}}")
    each(d_on, "week")
    # badges
    badge = up(T(s, "NEW BADGE UNLOCKED"), 2)
    icon(T(badge, "local_cafe"), "{{icon}}")
    settext(T(s, "Chaya Earned"), "{{label}}")
    each(badge, "badges", keep_siblings=True)
    # buttons
    btns = s.find_all("button")
    btns[0]["data-continue"] = ""
    settext(btns[0], "CONTINUE")
    share = btns[1]
    share["data-share"] = ""
    save(root, "summary")
