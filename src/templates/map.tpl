<div class="stitch-root bg-background text-on-background font-body antialiased min-h-screen pb-24">
{{{topbar}}}
<main class="max-w-md mx-auto px-4 pt-4 space-y-4">
<div class="bg-surface-container-lowest rounded-[20px] border-2 border-surface-variant border-b-4 p-3 flex items-center gap-3 min-h-[84px]" data-status="" aria-live="polite"><div class="w-12 h-12 rounded-full overflow-hidden bg-primary-container shrink-0" data-buddy-head=""><img alt="Your buddy" class="w-full h-full object-cover" src="{{photo}}"/></div><div class="min-w-0 flex-1"><p class="font-headline font-extrabold text-sm text-on-surface">{{line}}</p><p class="text-xs font-semibold text-on-surface-variant min-h-[2rem]">{{sub}}</p></div><!--if:showFind--><button class="shrink-0 bg-primary text-on-primary font-headline font-extrabold text-sm px-4 py-2.5 rounded-xl border-b-4 border-primary-dim active:translate-y-1 active:border-b-0 transition-all duration-150 flex items-center gap-1" data-find="" type="button"><span class="material-symbols-outlined text-lg" data-icon="{{findIcon}}">{{findIcon}}</span>{{findLabel}}</button><!--/if:showFind--></div><section class="space-y-3">
<div class="flex items-center justify-between">
<h1 class="font-headline font-extrabold text-2xl text-on-surface tracking-tight">Play nearby</h1>
</div>
<div class="h-8 flex items-center" data-where="">
<!--if:usingFallback--><button class="text-xs font-bold text-primary bg-primary-container/60 px-3 py-1.5 rounded-full flex items-center gap-1 active:scale-95 transition-transform" data-use-location="" type="button"><span class="material-symbols-outlined text-sm" data-icon="location_on">location_on</span>Using Kochi centre · Use my location</button><!--/if:usingFallback-->
<!--unless:usingFallback--><span class="text-xs font-bold text-primary bg-primary-container/60 px-3 py-1.5 rounded-full flex items-center gap-1"><span class="material-symbols-outlined text-sm" data-icon="near_me">near_me</span>Near you</span><!--/unless:usingFallback-->
</div>
<div class="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1" id="filter-chips">
<button class="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-surface-container-lowest text-on-surface-variant border-2 border-surface-variant border-b-4 active:translate-y-0.5 transition-all duration-150" data-filter="all" data-off="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-surface-container-lowest text-on-surface-variant border-2 border-surface-variant border-b-4 active:translate-y-0.5 transition-all duration-150" data-on="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-primary text-on-primary border-2 border-primary-dim border-b-4 active:translate-y-0.5 transition-all duration-150" data-sel="{{f_all}}" type="button">
<span class="material-symbols-outlined text-lg" data-icon="explore" data-weight="fill" style="font-variation-settings: 'FILL' 1;">explore</span>
<span>All</span>
</button>
<button class="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-surface-container-lowest text-on-surface-variant border-2 border-surface-variant border-b-4 active:translate-y-0.5 transition-all duration-150" data-filter="gyms" data-off="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-surface-container-lowest text-on-surface-variant border-2 border-surface-variant border-b-4 active:translate-y-0.5 transition-all duration-150" data-on="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-primary text-on-primary border-2 border-primary-dim border-b-4 active:translate-y-0.5 transition-all duration-150" data-sel="{{f_gyms}}" type="button">
<span class="material-symbols-outlined text-lg" data-icon="fitness_center" data-weight="fill" style="font-variation-settings: 'FILL' 1;">fitness_center</span>
<span>Gyms</span>
</button>
<button class="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-surface-container-lowest text-on-surface-variant border-2 border-surface-variant border-b-4 active:translate-y-0.5 transition-all duration-150" data-filter="parks" data-off="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-surface-container-lowest text-on-surface-variant border-2 border-surface-variant border-b-4 active:translate-y-0.5 transition-all duration-150" data-on="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-primary text-on-primary border-2 border-primary-dim border-b-4 active:translate-y-0.5 transition-all duration-150" data-sel="{{f_parks}}" type="button">
<span class="material-symbols-outlined text-lg" data-icon="park" data-weight="fill" style="font-variation-settings: 'FILL' 1;">park</span>
<span>Parks</span>
</button>
<button class="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-primary text-on-primary border-2 border-primary-dim border-b-4 active:translate-y-0.5 transition-all duration-150" data-filter="turfs" data-off="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-surface-container-lowest text-on-surface-variant border-2 border-surface-variant border-b-4 active:translate-y-0.5 transition-all duration-150" data-on="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-primary text-on-primary border-2 border-primary-dim border-b-4 active:translate-y-0.5 transition-all duration-150" data-sel="{{f_turfs}}" type="button">
<span class="material-symbols-outlined text-lg" data-icon="sports_soccer" data-weight="fill" style="font-variation-settings: 'FILL' 1;">sports_soccer</span>
<span>Turfs</span>
</button>
<button class="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-primary text-on-primary border-2 border-primary-dim border-b-4 active:translate-y-0.5 transition-all duration-150" data-filter="pools" data-off="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-surface-container-lowest text-on-surface-variant border-2 border-surface-variant border-b-4 active:translate-y-0.5 transition-all duration-150" data-on="filter-chip flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap bg-primary text-on-primary border-2 border-primary-dim border-b-4 active:translate-y-0.5 transition-all duration-150" data-sel="{{f_pools}}" type="button">
<span class="material-symbols-outlined text-lg" data-icon="pool" data-weight="fill" style="font-variation-settings: 'FILL' 1;">pool</span>
<span>Pools</span>
</button>
</div>
</section>
<section class="relative w-full h-80 rounded-[20px] overflow-hidden border-2 border-surface-variant border-b-4 bg-surface-container-low shadow-sm"><div class="absolute inset-0 z-0" data-map=""></div>
<button aria-label="Recenter map" class="absolute bottom-3 right-3 w-10 h-10 rounded-xl bg-surface-container-lowest text-on-surface border-2 border-surface-variant border-b-4 flex items-center justify-center shadow-sm active:translate-y-0.5 transition-all z-[500]" data-recenter="" type="button">
<span class="material-symbols-outlined text-xl" data-icon="my_location">my_location</span>
</button>
</section>
<section class="space-y-3 pt-1 min-h-[200px]" data-list="">
<!--if:loading--><div class="space-y-3" aria-hidden="true"><!--each:skeleton--><div class="bg-surface-container-lowest rounded-[20px] border-2 border-surface-variant border-b-4 p-4 flex items-center gap-3 animate-pulse"><div class="w-12 h-12 rounded-2xl bg-surface-container-high shrink-0"></div><div class="flex-1 space-y-2"><div class="h-4 w-2/3 rounded bg-surface-container-high"></div><div class="h-3 w-1/2 rounded bg-surface-container"></div></div><div class="w-24 h-10 rounded-xl bg-surface-container-high"></div></div><!--/each:skeleton--></div><!--/if:loading-->
<!--if:ready--><!--each:places--><div class="bg-surface-container-lowest rounded-[20px] border-2 border-surface-variant border-b-4 p-4 flex items-center justify-between gap-3 cursor-pointer" data-place="{{$index}}" role="button" tabindex="0">
<div class="flex items-center gap-3 min-w-0">
<div class="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 {{bg}} {{fg}}">
<span class="material-symbols-outlined text-2xl" data-icon="{{icon}}" data-weight="fill" style="font-variation-settings: 'FILL' 1;">{{icon}}</span>
</div>
<div class="min-w-0">
<h2 class="font-headline font-extrabold text-base text-on-surface truncate">{{name}}</h2>
<p class="text-xs font-semibold text-on-surface-variant truncate"><span class="inline-block text-[10px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded-md mr-1 {{bg}} {{fg}}">{{label}}</span>{{distText}} · {{walk}} min{{sport}}</p>
</div>
</div>
<a aria-label="Directions to {{name}}" class="shrink-0 bg-primary text-on-primary font-headline font-extrabold text-sm px-3 py-2.5 rounded-xl border-b-4 border-primary-dim active:translate-y-1 active:border-b-0 transition-all duration-150 flex items-center gap-1" data-go="" href="{{url}}" rel="noopener" target="_blank"><span class="material-symbols-outlined text-lg" data-icon="directions">directions</span>Directions</a>
</div><!--/each:places-->
<!--unless:has--><div class="bg-surface-container-lowest rounded-[20px] border-2 border-surface-variant border-b-4 p-4 text-center font-semibold text-sm text-on-surface-variant">{{emptyText}}</div><!--/unless:has--><!--/if:ready-->
<!--if:failed--><div class="bg-surface-container-lowest rounded-[20px] border-2 border-surface-variant border-b-4 p-4 text-center font-semibold text-sm text-on-surface-variant">Nothing to show yet. Hit Retry when your connection is back.</div><!--/if:failed-->
</section>
<p class="text-[11px] font-semibold text-on-surface-variant text-center pb-4 flex items-center justify-center gap-1"><span class="material-symbols-outlined text-sm" data-icon="lock">lock</span>Your location stays in this browser. It is only used to find places near you.</p></main>
{{{tabbar}}}
</div>
