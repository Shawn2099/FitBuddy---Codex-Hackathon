<div class="stitch-root bg-background text-on-background min-h-screen pb-24 antialiased">
<header class="bg-surface dark:bg-inverse-surface flex justify-between items-center w-full px-4 py-3 sticky top-0 z-40">
<div class="flex items-center gap-2">
<button aria-label="Back" class="w-10 h-10 rounded-xl bg-surface-container-lowest border-2 border-outline-variant/40 border-b-4 flex items-center justify-center text-on-surface-variant active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-back="" type="button"><span class="material-symbols-outlined text-xl">arrow_back</span></button>
<span class="text-xl font-black font-headline text-primary dark:text-inverse-primary tracking-tight">Profile</span>
</div>
<div class="flex items-center gap-2">
<div class="items-center gap-1.5 text-[13px] whitespace-nowrap font-bold text-on-surface bg-surface-container-low px-2.5 py-1.5 rounded-full flex">
<span>{{streak}}🔥</span>
<span>{{xp}}💎</span>
<span>{{hearts}}❤️</span>
</div>
<a aria-label="Settings" class="w-10 h-10 rounded-xl bg-surface-container-lowest border-2 border-outline-variant/40 border-b-4 flex items-center justify-center text-on-surface-variant hover:bg-surface-container active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-settings="" href="#/settings">
<span class="material-symbols-outlined text-xl" data-icon="settings">settings</span>
</a>
</div>
</header>
<main class="max-w-md md:max-w-2xl mx-auto px-4 pt-2 space-y-6">
<section class="flex flex-col items-center text-center pt-2">
<div class="relative mb-3">
<div class="w-28 h-28 rounded-full p-1 bg-gradient-to-tr from-primary via-primary-fixed to-tertiary-container shadow-sm">
<div class="w-full h-full rounded-full bg-surface-container-lowest p-1 overflow-hidden flex items-center justify-center" data-buddy-head="">
<img alt="Your buddy" class="w-full h-full rounded-full object-cover wobble-avatar" src="{{photo}}"/>
</div>
</div>
<div class="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-tertiary-container text-on-tertiary-container text-xs font-extrabold px-3 py-0.5 rounded-full border-2 border-surface-container-lowest shadow-sm whitespace-nowrap">LVL {{level}}</div>
</div>
<h1 class="text-2xl font-extrabold font-headline text-on-surface tracking-tight mt-2">{{name}}</h1>
<p class="text-sm font-medium text-on-surface-variant mt-0.5">Level {{level}} · Joined {{joined}}</p>
</section>
<section class="grid grid-cols-2 gap-3.5">
<div class="bg-surface-container-lowest rounded-[20px] p-4 border-2 border-surface-variant border-b-4 flex items-center gap-3 active:translate-y-0.5 active:border-b-2 transition-all duration-150">
<div class="w-11 h-11 rounded-2xl bg-secondary-container/60 text-secondary flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl" data-icon="local_fire_department" data-weight="fill" style="font-variation-settings: 'FILL' 1;">local_fire_department</span>
</div>
<div>
<p class="text-base font-extrabold text-on-surface leading-tight">{{streak}} day</p>
<p class="text-xs font-semibold text-on-surface-variant">streak</p>
</div>
</div>
<div class="bg-surface-container-lowest rounded-[20px] p-4 border-2 border-surface-variant border-b-4 flex items-center gap-3 active:translate-y-0.5 active:border-b-2 transition-all duration-150">
<div class="w-11 h-11 rounded-2xl bg-primary-container/60 text-primary flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl" data-icon="diamond" data-weight="fill" style="font-variation-settings: 'FILL' 1;">diamond</span>
</div>
<div>
<p class="text-base font-extrabold text-on-surface leading-tight">{{xp}}</p>
<p class="text-xs font-semibold text-on-surface-variant">XP</p>
</div>
</div>
<div class="bg-surface-container-lowest rounded-[20px] p-4 border-2 border-surface-variant border-b-4 flex items-center gap-3 active:translate-y-0.5 active:border-b-2 transition-all duration-150">
<div class="w-11 h-11 rounded-2xl bg-tertiary-container/60 text-on-tertiary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl" data-icon="emoji_events" data-weight="fill" style="font-variation-settings: 'FILL' 1;">emoji_events</span>
</div>
<div>
<p class="text-base font-extrabold text-on-surface leading-tight">{{level}}</p>
<p class="text-xs font-semibold text-on-surface-variant">level</p>
</div>
</div>
<div class="bg-surface-container-lowest rounded-[20px] p-4 border-2 border-surface-variant border-b-4 flex items-center gap-3 active:translate-y-0.5 active:border-b-2 transition-all duration-150">
<div class="w-11 h-11 rounded-2xl bg-primary-fixed/40 text-on-primary-fixed-variant flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl" data-icon="exercise" data-weight="fill" style="font-variation-settings: 'FILL' 1;">exercise</span>
</div>
<div>
<p class="text-base font-extrabold text-on-surface leading-tight">{{totalReps}}</p>
<p class="text-xs font-semibold text-on-surface-variant">reps</p>
</div>
</div>
</section>
<section class="bg-surface-container-lowest rounded-[20px] p-5 border-2 border-surface-variant border-b-4">
<div class="flex items-center justify-between mb-4">
<h2 class="text-lg font-extrabold font-headline text-on-surface">This week</h2>
<div class="flex items-center gap-3 text-xs font-bold">
<span class="flex items-center gap-1.5 text-primary">
<span class="w-2.5 h-2.5 rounded-full bg-primary inline-block"></span>
            Reps
          </span>
<!--if:form--><span class="flex items-center gap-1.5 text-secondary">
<span class="w-2.5 h-2.5 rounded-full bg-secondary inline-block"></span>Form {{form}}%</span><!--/if:form-->
</div>
</div>
<div class="relative pt-4 pb-1">
<svg class="absolute inset-x-0 top-4 h-28 w-full pointer-events-none z-10" preserveaspectratio="none" viewbox="0 0 280 100">
<!--each:dots--><circle cx="{{x}}" cy="{{y}}" fill="#904800" r="3.5"></circle><!--/each:dots-->
</svg>
<div class="grid grid-cols-7 gap-2 items-end h-32 relative z-0">
<!--each:week--><div class="flex flex-col items-center gap-2 h-full justify-end" data-sel="{{today}}">
<div class="w-full max-w-[26px] bg-primary/85 rounded-t-xl border-b-4 border-primary-dim transition-all" data-off="w-full max-w-[26px] bg-primary/85 rounded-t-xl border-b-4 border-primary-dim transition-all" data-on="w-full max-w-[26px] bg-primary rounded-t-xl border-b-4 border-primary-dim transition-all" style="height:{{h}}%" title="{{reps}} reps"></div>
<span class="text-xs font-bold text-on-surface-variant" data-off="text-xs font-bold text-on-surface-variant" data-on="text-xs font-bold text-primary" data-sel="{{today}}">{{label}}</span>
</div><!--/each:week-->
</div>
</div>
<!--if:noReps--><p class="text-sm font-semibold text-on-surface-variant text-center mt-3">No reps yet. One desk snack and your first bar grows, eda!</p><!--/if:noReps-->
</section>
<section class="space-y-3">
<div class="flex items-center justify-between px-1">
<h2 class="text-lg font-extrabold font-headline text-on-surface">Badges</h2>
<span class="text-xs font-bold text-primary">{{earnedCount}} of {{badgeCount}} earned</span>
</div>
<div class="grid grid-cols-4 gap-2.5">
<!--each:badges--><div class="bg-surface-container-lowest rounded-2xl p-2.5 border-2 border-tertiary-container border-b-4 flex flex-col items-center text-center gap-1.5" data-off="bg-surface-container-low rounded-2xl p-2.5 border-2 border-surface-variant border-b-4 flex flex-col items-center text-center gap-1.5 opacity-65" data-on="bg-surface-container-lowest rounded-2xl p-2.5 border-2 border-tertiary-container border-b-4 flex flex-col items-center text-center gap-1.5" data-sel="{{earned}}" title="{{hint}}">
<div class="w-11 h-11 rounded-full bg-tertiary-container text-on-tertiary-container flex items-center justify-center" data-off="w-11 h-11 rounded-full bg-surface-container-highest text-on-surface-variant flex items-center justify-center" data-on="w-11 h-11 rounded-full bg-tertiary-container text-on-tertiary-container flex items-center justify-center">
<span class="material-symbols-outlined text-2xl" data-icon="{{icon}}" data-weight="fill" style="font-variation-settings: 'FILL' 1;">{{icon}}</span>
</div>
<span class="text-[11px] font-bold text-on-surface leading-tight" data-off="text-[11px] font-bold text-on-surface-variant leading-tight" data-on="text-[11px] font-bold text-on-surface leading-tight">{{label}}</span>
</div><!--/each:badges-->
</div>
</section>
<a class="w-full h-12 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 flex items-center justify-center gap-2 font-label-lg text-label-lg text-on-surface active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-help="" href="#/help?kind=blocked&from=profile"><span class="material-symbols-outlined text-[22px]">help</span>Help and camera tips</a>
</main>
{{{tabbar}}}
</div>
