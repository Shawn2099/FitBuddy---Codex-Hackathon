<div class="stitch-root bg-background text-on-background min-h-screen flex justify-center">
<div class="w-full max-w-[412px] min-h-screen bg-background flex flex-col relative pb-24">
{{{topbar}}}
<main class="flex-1 px-5 pt-2 flex flex-col gap-5">
<div class="bg-surface-container p-1.5 rounded-xl flex items-center gap-1.5 border-2 border-outline-variant">
<button class="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg border-b-4 border-primary active:translate-y-0.5 active:border-b-0 transition-all duration-150" data-mode="desk" data-off="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-on-surface-variant font-label-lg text-label-lg hover:bg-surface-container-high transition-all duration-150" data-on="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg border-b-4 border-primary active:translate-y-0.5 active:border-b-0 transition-all duration-150" data-sel="{{deskOn}}" type="button">
<span class="material-symbols-outlined text-[20px]" data-icon="laptop_mac" style="font-variation-settings: 'FILL' 1;">laptop_mac</span>
<span>Desk</span>
</button>
<button class="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-on-surface-variant font-label-lg text-label-lg hover:bg-surface-container-high transition-all duration-150" data-mode="home" data-off="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-on-surface-variant font-label-lg text-label-lg hover:bg-surface-container-high transition-all duration-150" data-on="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg border-b-4 border-primary active:translate-y-0.5 active:border-b-0 transition-all duration-150" data-sel="{{homeOn}}" type="button">
<span class="material-symbols-outlined text-[20px]" data-icon="home" style="font-variation-settings: 'FILL' 1;">home</span>
<span>Home</span>
</button>
</div>
<section class="flex items-center justify-between gap-3 pt-1">
<div class="flex flex-col items-start flex-1">
<div class="bg-surface-container-lowest border-2 border-outline-variant border-b-4 rounded-xl px-3.5 py-2.5 mb-3 relative">
<p class="font-title-md text-title-md text-on-surface leading-snug" data-greeting="">{{greeting}}</p>
<div class="w-3 h-3 bg-surface-container-lowest border-r-2 border-b-2 border-outline-variant rotate-45 absolute -bottom-2 left-6"></div>
</div>
<div aria-label="Your buddy. Tap to log water, chai or a snack" class="flex flex-col items-center ml-4 cursor-pointer" data-buddy="" role="button" tabindex="0">
<div class="animate-wobble relative z-10">
<div class="w-20 h-20 rounded-full p-1 bg-gradient-to-tr from-primary-container to-tertiary-fixed-dim shadow-sm" data-buddy-head="">
<img alt="Your buddy" class="w-full h-full rounded-full object-cover bg-surface-container-high" src="{{photo}}"/>
</div>
</div>
<div class="w-12 h-9 bg-primary-container rounded-t-xl rounded-b-lg -mt-2 border-2 border-primary flex items-center justify-center relative">
<div class="w-6 h-1.5 bg-tertiary-fixed-dim rounded-full mt-1"></div>
</div>
</div><p class="mt-1 ml-1 font-label-md text-label-md text-on-surface-variant">Tap me to log water, chai or a snack</p>
</div>
<!--if:deskOn--><div class="flex flex-col items-center justify-center shrink-0">
<div class="relative w-28 h-28 flex items-center justify-center">
<svg class="w-full h-full -rotate-90" viewbox="0 0 100 100">
<circle cx="50" cy="50" fill="none" r="42" stroke="#e4e2dd" stroke-width="10"></circle>
<circle cx="50" cy="50" fill="none" r="42" stroke="url(#timerGrad)" stroke-dasharray="264" stroke-dashoffset="{{ringOffset}}" stroke-linecap="round" stroke-width="10"></circle>
<defs>
<lineargradient id="timerGrad" x1="0%" x2="100%" y1="0%" y2="0%">
<stop offset="0%" stop-color="#0fb5a3"></stop>
<stop offset="100%" stop-color="#ff8a1f"></stop>
</lineargradient>
</defs>
</svg>
<div class="absolute inset-0 flex flex-col items-center justify-center text-center">
<span class="font-headline-md text-headline-md text-on-surface leading-none">{{minutes}}</span>
<span class="font-label-md text-label-md text-on-surface-variant mt-0.5">min sitting</span>
</div>
</div>
</div><!--/if:deskOn-->
</section>
<section class="bg-surface-container-lowest rounded-xl border-2 border-outline-variant border-b-4 p-5 flex flex-col gap-4">
<div class="flex flex-col gap-1">
<span class="font-label-md text-label-md text-secondary uppercase tracking-wider">{{planKicker}}</span>
<h1 class="font-headline-md text-headline-md text-on-surface">{{plan.title}}</h1>
</div>
<div class="flex flex-col gap-3">
<!--each:exercises--><div class="flex items-center justify-between bg-surface-container-low px-3.5 py-2.5 rounded-lg">
<div class="flex items-center gap-3">
<span class="material-symbols-outlined text-primary-container" data-icon="{{icon}}" style="font-variation-settings: 'FILL' 1;">{{icon}}</span>
<span class="font-title-md text-title-md text-on-surface">{{label}}</span>
</div>
<span class="font-label-md text-label-md text-on-surface-variant">x{{target}}</span>
</div><!--/each:exercises-->
</div>
<div class="flex items-center gap-2 text-on-surface-variant px-1">
<span class="material-symbols-outlined text-tertiary-container text-[18px]" data-icon="auto_awesome" style="font-variation-settings: 'FILL' 1;">auto_awesome</span>
<span class="font-body-md text-body-md">{{plan.reason}}</span>
</div><!--if:plan.safetyNote--><p class="rounded-lg bg-secondary-fixed px-3.5 py-2.5 font-body-md text-body-md text-on-secondary-fixed-variant">{{plan.safetyNote}}</p><!--/if:plan.safetyNote-->
<button class="w-full h-14 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg uppercase tracking-wider border-b-4 border-primary active:translate-y-1 active:border-b-0 transition-all duration-150 flex items-center justify-center gap-2" data-start="" type="button">
<span class="material-symbols-outlined" data-icon="play_arrow" style="font-variation-settings: 'FILL' 1;">play_arrow</span>
<span>{{startLabel}}</span>
</button>
</section>
<section class="flex flex-col gap-3">
<h2 class="font-title-lg text-title-lg text-on-surface">Today</h2>
<div class="grid grid-cols-3 gap-2.5">
<div class="bg-surface-container-lowest border-2 border-outline-variant border-b-4 rounded-xl p-3 flex flex-col items-center gap-1">
<span class="material-symbols-outlined text-primary-container" data-icon="water_drop" style="font-variation-settings: 'FILL' 1;">water_drop</span>
<span class="font-title-md text-title-md text-on-surface">{{water}}/8</span>
<span class="font-label-md text-label-md text-on-surface-variant">Water</span>
</div>
<div class="bg-surface-container-lowest border-2 border-outline-variant border-b-4 rounded-xl p-3 flex flex-col items-center gap-1">
<span class="material-symbols-outlined text-secondary-container" data-icon="directions_run" style="font-variation-settings: 'FILL' 1;">directions_run</span>
<span class="font-title-md text-title-md text-on-surface">{{moves}}</span>
<span class="font-label-md text-label-md text-on-surface-variant">Moves</span>
</div>
<div class="bg-surface-container-lowest border-2 border-outline-variant border-b-4 rounded-xl p-3 flex flex-col items-center gap-1">
<span class="material-symbols-outlined text-tertiary-container" data-icon="bolt" style="font-variation-settings: 'FILL' 1;">bolt</span>
<span class="font-title-md text-title-md text-on-surface">{{snacks}}</span>
<span class="font-label-md text-label-md text-on-surface-variant">Snacks</span>
</div>
</div><section class="grid grid-cols-2 gap-2.5" data-accountable="">
<a class="rounded-xl bg-secondary-container text-on-secondary-container border-b-4 border-secondary p-3.5 flex flex-col gap-1.5 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-call="" href="#/call"><span class="material-symbols-outlined text-[28px]" style="font-variation-settings: 'FILL' 1;">call</span><span class="font-title-md text-title-md leading-tight">Buddy call</span><span class="font-label-md text-label-md opacity-80">Check in, make a promise</span></a>
<a class="rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 p-3.5 flex flex-col gap-1.5 text-on-surface active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-snap="" href="#/snap"><span class="material-symbols-outlined text-[28px] text-primary-container" style="font-variation-settings: 'FILL' 1;">photo_camera</span><span class="font-title-md text-title-md leading-tight">Snap meal</span><span class="font-label-md text-label-md text-on-surface-variant">AI counts the calories</span></a>
</section><!--if:deskOn--><section class="grid grid-cols-2 gap-2.5">
<!--if:canFloat--><button class="h-12 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 font-label-lg text-label-lg text-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-float="" type="button"><span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">picture_in_picture_alt</span>Desk buddy</button><!--/if:canFloat-->
<!--if:canNotify--><button class="h-12 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 font-label-lg text-label-lg text-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-notify="" type="button"><span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">notifications</span>Nudge me</button><!--/if:canNotify-->
</section><!--/if:deskOn-->
</section>
</main>
{{{tabbar}}}
</div>
</div>
