<header class="bg-surface sticky top-0 z-40 w-full px-3 py-2.5 flex flex-wrap items-center justify-between gap-y-1.5">
<a class="flex items-center gap-1.5 min-w-0" href="#/today">
<span class="material-symbols-outlined text-primary" data-icon="fitness_center" style="font-variation-settings: 'FILL' 1;">fitness_center</span>
<span class="hidden min-[480px]:inline font-headline-sm text-headline-sm font-extrabold text-primary tracking-tight">FitBuddy</span>
</a>
<div class="flex items-center gap-1">
<button class="flex items-center gap-1 bg-secondary-fixed px-2 py-1 rounded-full active:translate-y-0.5" data-stat="{{streakTip}}" type="button" aria-label="{{streakTip}}">
<span class="text-sm leading-none">🔥</span><span class="font-label-md text-label-md text-on-secondary-fixed-variant leading-none">{{streak}}<span class="text-[10px] font-semibold opacity-80"> day</span></span>
</button>
<button class="flex items-center gap-1 bg-primary-fixed px-2 py-1 rounded-full active:translate-y-0.5" data-stat="{{xpTip}}" type="button" aria-label="{{xpTip}}">
<span class="text-sm leading-none">💎</span><span class="font-label-md text-label-md text-on-primary-fixed-variant leading-none">{{xp}}<span class="text-[10px] font-semibold opacity-80"> XP</span></span>
</button>
<button class="flex items-center gap-1 bg-error-container px-2 py-1 rounded-full active:translate-y-0.5" data-stat="{{heartsTip}}" type="button" aria-label="{{heartsTip}}">
<span class="text-sm leading-none">❤️</span><span class="font-label-md text-label-md text-on-error-container leading-none">{{hearts}}<span class="text-[10px] font-semibold opacity-80"> energy</span></span>
</button>
<a aria-label="Profile and settings" class="w-9 h-9 rounded-full overflow-hidden border-2 border-primary-container bg-surface-container shrink-0 active:translate-y-0.5" data-profile-link="" href="#/profile"><img alt="" class="w-full h-full object-cover" src="{{photo}}"/></a>
</div>
<p class="hidden basis-full rounded-xl bg-surface-container px-3 py-1.5 text-xs font-bold text-on-surface" data-stat-tip="" role="status"></p>
</header>
