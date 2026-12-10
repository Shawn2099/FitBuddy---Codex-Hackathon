import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from stitch_lib import *  # noqa: E402,F403


TOUR_BTN = """<button class="w-full h-12 rounded-2xl bg-surface-container-lowest text-on-surface font-headline font-extrabold text-base border-2 border-surface-variant border-b-4 border-b-outline-variant active:translate-y-0.5 active:border-b-2 transition-all duration-150 flex items-center justify-center gap-2" data-tour="" type="button">
<span class="material-symbols-outlined text-xl">tour</span>
<span>Show the tour again</span>
</button>
"""

DEMO_BLOCK = """<div class="w-full mt-2 pt-4 border-t-2 border-surface-variant flex flex-col gap-3" data-demo-tools="">
<div class="flex items-center justify-between">
<span class="font-label font-bold text-xs tracking-wide text-on-surface-variant">DEMO TOOLS</span>
<span class="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label font-bold text-xs tracking-wide hidden" data-demo-chip="">Demo data</span>
</div>
<button class="w-full h-12 rounded-2xl bg-surface-container-lowest text-on-surface font-headline font-extrabold text-base border-2 border-surface-variant border-b-4 border-b-outline-variant active:translate-y-0.5 active:border-b-2 transition-all duration-150 flex items-center justify-center gap-2" data-demo-load="" type="button">
<span class="material-symbols-outlined text-xl">auto_awesome</span>
<span>Load demo data</span>
</button>
<button class="w-full h-12 rounded-2xl bg-error-container text-on-error-container font-headline font-extrabold text-base border-b-4 border-error active:translate-y-0.5 active:border-b-0 transition-all duration-150 flex items-center justify-center gap-2" data-demo-reset="" type="button">
<span class="material-symbols-outlined text-xl">delete_forever</span>
<span>Reset everything</span>
</button>
</div>"""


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
    # Demo mode controls, under the retry button.
    retry.parent.append(frag(TOUR_BTN))
    retry.parent.append(frag(DEMO_BLOCK))
    save(root, "help")
