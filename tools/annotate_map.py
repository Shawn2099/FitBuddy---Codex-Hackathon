"""Map screen: Stitch map.html -> src/templates/map.tpl (live Leaflet map + Overpass places)"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from stitch_lib import *  # noqa: E402,F403


def run():
    s = load("map")
    root = s.div
    root.find("header").replace_with("{{{topbar}}}")
    root.find("nav").replace_with("{{{tabbar}}}")
    settext(T(s, "Kochi"), "{{area}}")
    settext(T(s, "Play nearby"), "Play nearby")

    # filter chips
    chips = s.select("#filter-chips .filter-chip")
    by = {c["data-filter"]: c for c in chips}
    on, off = frag(str(by["turfs"])).find("button"), frag(str(by["all"])).find("button")
    for key, c in by.items():
        sel(c, on, off, "{{f_%s}}" % key)

    # map: swap static image + demo overlays for the live map container
    box = s.select_one("section.relative.w-full.h-80")
    recenter = box.select_one('button[aria-label="Recenter map"]')
    for c in kids(box):
        if c is not recenter:
            c.decompose()
    box.insert(0, frag('<div data-map class="absolute inset-0 z-0"></div>').div)
    recenter["data-recenter"] = ""
    recenter["class"] = recenter["class"] + ["z-[500]"]

    # list
    lst = s.select("main > section")[2]
    rows = kids(lst)
    row = rows[0]
    each(row, "places")
    row["data-place"] = "{{$index}}"
    row["class"] = row["class"] + ["cursor-pointer"]
    badge = kids(kids(kids(row)[0])[0])[0] if False else row.select_one("div.w-12")
    badge["class"] = [c for c in badge["class"] if not c.startswith(("bg-", "text-on-"))] + ["{{bg}}", "{{fg}}"]
    badge["class"] = " ".join(badge["class"])
    ic = badge.find("span")
    icon(ic, "{{icon}}")
    settext(row.find("h2"), "{{name}}")
    settext(row.select_one("p"), "{{distText}} · {{walk}} min walk{{sport}}")
    go = row.find("button")
    a = frag(str(go)).find("button")
    a.name = "a"
    del a["type"]
    a["href"] = "{{url}}"
    a["target"] = "_blank"
    a["rel"] = "noopener"
    a["data-go"] = ""
    a["aria-label"] = "Directions to {{name}}"
    go.replace_with(a)
    chev = row.find_all("span", recursive=False)
    for c in chev:
        c.decompose()
    row.append  # noqa
    empty = frag('<div class="bg-surface-container-lowest rounded-[20px] border-2 border-surface-variant border-b-4 p-4 text-center font-semibold text-sm text-on-surface-variant">Nothing in this filter nearby. Try another chip!</div>').div
    lst["data-list"] = ""
    lst.append(frag("<!--unless:has-->").contents[0])
    lst.append(empty)
    lst.append(frag("<!--/unless:has-->").contents[0])
    # whole list only when ready
    lst.insert_before(frag("<!--if:ready-->").contents[0])
    lst.insert_after(frag("<!--/if:ready-->").contents[0])

    # status card (buddy line / states) above the chips
    status = frag(
        '<div data-status class="bg-surface-container-lowest rounded-[20px] border-2 border-surface-variant border-b-4 p-3 flex items-center gap-3">'
        '<div class="w-12 h-12 rounded-full overflow-hidden bg-primary-container shrink-0" data-buddy-head><img alt="Your buddy" class="w-full h-full object-cover" src="{{photo}}"/></div>'
        '<div class="min-w-0 flex-1">'
        '<p class="font-headline font-extrabold text-sm text-on-surface">{{line}}</p>'
        '<p class="text-xs font-semibold text-on-surface-variant">{{sub}}</p>'
        '</div>'
        '<!--if:showFind--><button data-find type="button" class="shrink-0 bg-primary text-on-primary font-headline font-extrabold text-sm px-4 py-2.5 rounded-xl border-b-4 border-primary-dim active:translate-y-1 active:border-b-0 transition-all duration-150 flex items-center gap-1"><span class="material-symbols-outlined text-lg" data-icon="{{findIcon}}">{{findIcon}}</span>{{findLabel}}</button><!--/if:showFind-->'
        '</div>'
    ).div
    section = s.select_one("main > section")
    section.insert_before(status)
    main = s.find("main")
    main.append(frag('<p class="text-[11px] font-semibold text-on-surface-variant text-center pb-4 flex items-center justify-center gap-1"><span class="material-symbols-outlined text-sm" data-icon="lock">lock</span>Your location stays in this browser. It only goes to OpenStreetMap to find places.</p>').p)
    save(root, "map")
