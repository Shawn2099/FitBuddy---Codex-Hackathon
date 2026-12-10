import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from stitch_lib import *  # noqa: E402,F403


def run():
    s = load("help")
    root = s.div
    back = s.find("button", attrs={"aria-label": "Go back"})
    back["data-back"] = ""
    back["aria-label"] = "Back"
    settext(T(s, "I can't see you yet!"), "{{title}}")
    settext(T(s, "Let FitBuddy use the camera so I can count your reps."), "{{lead}}")
    card = kids(s.find("section", attrs={"aria-label": "How to enable camera"}))[0]
    ic = card.find("span", class_="material-symbols-outlined")
    del ic["data-icon"]
    icon(ic, "{{icon}}")
    ic["data-icon"] = "{{icon}}"
    badge = ic.find_next_sibling("span")
    settext(badge, "{{n}}")
    settext(card.find("p"), "{{text}}")
    each(card, "steps")
    retry = T(s, "TRY AGAIN").parent
    retry["data-retry"] = ""
    skip = T(s, "Use without camera (tap to count)")
    skip.decompose()
    save(root, "help")
