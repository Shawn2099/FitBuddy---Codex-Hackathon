<div class="stitch-root bg-background text-on-background min-h-screen flex justify-center">
<div class="w-full max-w-[412px] min-h-screen bg-background flex flex-col relative pb-24">
{{{topbar}}}
<main class="flex-1 px-5 pt-2 flex flex-col gap-5">
<section class="flex items-center gap-3">
<div aria-label="Your buddy. Tap to log water, chai or a snack" class="flex flex-col items-center cursor-pointer shrink-0 w-24" data-buddy="" role="button" tabindex="0">
<div class="animate-wobble relative z-10">
<div class="w-20 h-20 rounded-full p-1 bg-gradient-to-tr from-primary-container to-tertiary-fixed-dim shadow-sm" data-buddy-head="">
<img alt="Your buddy" class="w-full h-full rounded-full object-cover bg-surface-container-high" src="{{photo}}"/>
</div>
</div>
<div class="w-12 h-9 bg-primary-container rounded-t-xl rounded-b-lg -mt-2 border-2 border-primary flex items-center justify-center relative">
<div class="w-6 h-1.5 bg-tertiary-fixed-dim rounded-full mt-1"></div>
</div>
</div>
<div class="flex-1 bg-surface-container-lowest border-2 border-outline-variant border-b-4 rounded-xl px-3.5 py-2.5 relative">
<p class="font-title-md text-title-md text-on-surface leading-snug" data-greeting="">{{greeting}}</p>
<div class="w-3 h-3 bg-surface-container-lowest border-l-2 border-b-2 border-outline-variant rotate-45 absolute top-1/2 -left-[7px] -mt-1.5"></div>
</div>
</section>
<p data-buddy-hint="" class="-mt-3 text-center font-label-md text-label-md text-on-surface-variant">Tap me to log water, chai, snacks</p>
<section class="bg-surface-container-lowest rounded-xl border-2 border-outline-variant border-b-4 p-5 flex flex-col items-center text-center gap-3" data-next-step="{{step.id}}">
<span class="w-20 h-20 rounded-full bg-primary-fixed flex items-center justify-center">
<span class="material-symbols-outlined text-primary text-[44px]" data-icon="{{step.icon}}" style="font-variation-settings: 'FILL' 1;">{{step.icon}}</span>
</span>
<h1 class="font-headline-md text-headline-md text-on-surface">{{step.title}}</h1>
<p class="font-body-md text-body-md text-on-surface-variant">{{step.why}}</p>
<button class="w-full h-14 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg border-b-4 border-primary active:translate-y-1 active:border-b-0 transition-all duration-150 flex items-center justify-center gap-2" data-next-step-action="" type="button">
<span class="material-symbols-outlined" data-icon="play_arrow" style="font-variation-settings: 'FILL' 1;">play_arrow</span>
<span>{{step.label}}</span>
</button>
</section>
<section class="flex flex-col gap-2">
<h2 class="font-title-lg text-title-lg text-on-surface">Today</h2>
<button class="grid grid-cols-3 gap-2.5 text-left" data-stats="" type="button" aria-label="Open quick log">
<span class="bg-surface-container-lowest border-2 border-outline-variant border-b-4 rounded-xl p-2.5 flex flex-col items-center gap-0.5">
<span class="material-symbols-outlined text-primary-container" data-icon="water_drop" style="font-variation-settings: 'FILL' 1;">water_drop</span>
<span class="font-title-md text-title-md text-on-surface">{{water}}/8</span>
<span class="font-label-md text-label-md text-on-surface-variant">Water</span>
</span>
<span class="bg-surface-container-lowest border-2 border-outline-variant border-b-4 rounded-xl p-2.5 flex flex-col items-center gap-0.5">
<span class="material-symbols-outlined text-secondary-container" data-icon="directions_run" style="font-variation-settings: 'FILL' 1;">directions_run</span>
<span class="font-title-md text-title-md text-on-surface">{{moves}}</span>
<span class="font-label-md text-label-md text-on-surface-variant">Moves</span>
</span>
<span class="bg-surface-container-lowest border-2 border-outline-variant border-b-4 rounded-xl p-2.5 flex flex-col items-center gap-0.5">
<span class="material-symbols-outlined text-tertiary-container" data-icon="bolt" style="font-variation-settings: 'FILL' 1;">bolt</span>
<span class="font-title-md text-title-md text-on-surface">{{snacks}}</span>
<span class="font-label-md text-label-md text-on-surface-variant">Snacks</span>
</span>
</button>
</section>
<section class="flex flex-col gap-2.5">
<button class="w-full rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 p-3.5 flex items-center gap-3 text-left active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-go="desk" type="button">
<span class="material-symbols-outlined text-primary-container text-[32px]" data-icon="laptop_mac" style="font-variation-settings: 'FILL' 1;">laptop_mac</span>
<span class="flex-1 flex flex-col"><span class="font-title-md text-title-md text-on-surface">Desk workout</span><span class="font-label-md text-label-md text-on-surface-variant">{{deskLine}}</span></span>
<span class="material-symbols-outlined text-on-surface-variant" data-icon="chevron_right">chevron_right</span>
</button>
<button class="w-full rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 p-3.5 flex items-center gap-3 text-left active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-go="home" type="button">
<span class="material-symbols-outlined text-secondary-container text-[32px]" data-icon="home" style="font-variation-settings: 'FILL' 1;">home</span>
<span class="flex-1 flex flex-col"><span class="font-title-md text-title-md text-on-surface">Home workout</span><span class="font-label-md text-label-md text-on-surface-variant">Full body, phone on the floor</span></span>
<span class="material-symbols-outlined text-on-surface-variant" data-icon="chevron_right">chevron_right</span>
</button>
<a class="w-full rounded-xl bg-secondary-container text-on-secondary-container border-b-4 border-secondary p-3.5 flex items-center gap-3 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-call="" href="#/call">
<span class="material-symbols-outlined text-[32px]" data-icon="call" style="font-variation-settings: 'FILL' 1;">call</span>
<span class="flex-1 flex flex-col"><span class="font-title-md text-title-md">Talk to your buddy</span><span class="font-label-md text-label-md opacity-80">Check in, make a promise</span></span>
<span class="material-symbols-outlined" data-icon="chevron_right">chevron_right</span>
</a>
</section>
</main>
{{{tabbar}}}
</div>
</div>
