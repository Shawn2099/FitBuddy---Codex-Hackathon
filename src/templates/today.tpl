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
{{{bodyStrip}}}
<section aria-label="Today" class="flex flex-col gap-2.5" data-today-panel="">
<h2 class="font-title-lg text-title-lg text-on-surface">Today</h2>
<div class="bg-surface-container-lowest border-2 border-outline-variant border-b-4 rounded-xl p-3.5 flex items-center gap-3" data-ring="water">
<span class="max-[379px]:hidden w-11 h-11 rounded-full bg-primary-fixed flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-primary" data-icon="water_drop" style="font-variation-settings: 'FILL' 1;">water_drop</span></span>
<div class="flex-1 min-w-0">
<p class="font-title-md text-title-md text-on-surface leading-tight">Water <span data-water-count="">{{water}}/8</span></p>
<div class="mt-1.5 h-2.5 w-full bg-surface-container rounded-full overflow-hidden border border-surface-variant"><div class="h-full bg-primary-container rounded-full" style="width: {{waterPct}}%;"></div></div>
</div>
<button class="h-11 px-3 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg border-b-4 border-primary active:translate-y-0.5 active:border-b-0 transition-all duration-150 flex items-center gap-1 shrink-0" data-add-water="" type="button"><span class="material-symbols-outlined text-[20px]">add</span>Glass</button>
</div>
<div class="bg-surface-container-lowest border-2 border-outline-variant border-b-4 rounded-xl p-3.5 flex items-center gap-3" data-ring="move">
<span class="max-[379px]:hidden w-11 h-11 rounded-full bg-secondary-fixed flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-secondary" data-icon="directions_run" style="font-variation-settings: 'FILL' 1;">directions_run</span></span>
<div class="flex-1 min-w-0">
<p class="font-title-md text-title-md text-on-surface leading-tight">Move <span class="font-body-md text-body-md text-on-surface-variant">{{moveLine}}</span></p>
<div class="mt-1.5 h-2.5 w-full bg-surface-container rounded-full overflow-hidden border border-surface-variant"><div class="h-full bg-secondary-container rounded-full" style="width: {{movePct}}%;"></div></div>
</div>
</div>
<div class="bg-surface-container-lowest border-2 border-outline-variant border-b-4 rounded-xl p-3.5 flex items-center gap-3" data-ring="intake">
<span class="max-[379px]:hidden w-11 h-11 rounded-full bg-tertiary-fixed flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-tertiary" data-icon="restaurant" style="font-variation-settings: 'FILL' 1;">restaurant</span></span>
<div class="flex-1 min-w-0">
<p class="font-title-md text-title-md text-on-surface leading-tight">Intake</p>
<p class="font-body-md text-body-md text-on-surface-variant leading-snug">{{intakeLine}}</p>
<div class="mt-1.5 h-2.5 w-full bg-surface-container rounded-full overflow-hidden border border-surface-variant"><div class="h-full bg-tertiary-fixed-dim rounded-full" style="width: {{intakePct}}%;"></div></div>
</div>
<button class="h-11 px-3 rounded-xl bg-surface-container-lowest text-primary font-label-lg text-label-lg border-2 border-outline-variant border-b-4 active:translate-y-0.5 active:border-b-2 transition-all duration-150 flex items-center gap-1 shrink-0" data-snap="" type="button"><span class="material-symbols-outlined text-[20px]" style="font-variation-settings: 'FILL' 1;">photo_camera</span>Snap meal</button>
</div>
<div class="bg-surface-container-lowest border-2 border-outline-variant border-b-4 rounded-xl p-3.5 flex items-center gap-3" data-sitting="">
<span class="max-[379px]:hidden w-11 h-11 rounded-full bg-surface-container flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-on-surface-variant" data-icon="chair" style="font-variation-settings: 'FILL' 1;">chair</span></span>
<div class="flex-1 min-w-0"><p class="font-title-md text-title-md text-on-surface leading-tight">{{sitMin}} min sitting</p><p class="font-body-md text-body-md text-on-surface-variant leading-snug">{{sitNote}}</p></div>
<button class="h-11 px-3 rounded-xl bg-secondary-container text-on-secondary-container font-label-lg text-label-lg border-b-4 border-secondary active:translate-y-0.5 active:border-b-0 transition-all duration-150 flex items-center gap-1 shrink-0" data-go="desk" type="button"><span class="material-symbols-outlined text-[20px]" style="font-variation-settings: 'FILL' 1;">accessibility_new</span>Stand up now</button>
</div>
</section>
</main>
{{{tabbar}}}
</div>
</div>
