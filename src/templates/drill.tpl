<div class="stitch-root bg-surface text-on-surface font-body-md text-body-md min-h-[100dvh] antialiased">

<!-- Pick a sport and a drill -->
<div class="max-w-[412px] mx-auto min-h-[100dvh] flex flex-col px-4 pt-4 pb-8 gap-4" data-view="pick">
<header class="flex items-center justify-between gap-2 py-1">
<button aria-label="Close" class="w-10 h-10 rounded-xl bg-surface-container-lowest border-2 border-surface-variant border-b-4 flex items-center justify-center text-on-surface-variant active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-close="" type="button">
<span class="material-symbols-outlined text-[22px]">close</span>
</button>
<h1 class="font-headline-sm text-headline-sm text-on-surface tracking-tight text-center">Live drill</h1>
<div class="w-10"></div>
</header>
<h2 class="font-title-md text-title-md text-on-surface text-center">Practise in front of me, I will coach you live</h2>

<section class="flex flex-col gap-2">
<h3 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">1. Pick your sport</h3>
<div class="grid grid-cols-4 gap-2" data-sports=""></div>
</section>

<section class="flex flex-col gap-2">
<h3 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">2. Pick a drill</h3>
<div class="flex flex-col gap-2" data-drills=""></div>
</section>

<section class="rounded-xl border-2 border-primary-container border-b-4 bg-primary-fixed/40 p-4 flex flex-col gap-2" data-placement="">
<h3 class="font-label-lg text-label-lg text-primary uppercase tracking-wider flex items-center gap-2"><span class="material-symbols-outlined text-[20px]">smartphone</span>Place your phone</h3>
<ul class="flex flex-col gap-1 list-disc pl-5">
<li>Lean it on the floor against a wall or bag, screen facing you.</li>
<li>Stand 2 to 3 metres away so I see you from head to feet.</li>
<li>Good light, clear floor. Warm up first and stop if anything hurts.</li>
</ul>
<p class="font-body-md text-body-md text-on-surface-variant">Only short text numbers go to OpenAI for the voice. The video stays on your phone.</p>
</section>

<p class="hidden font-body-md text-body-md text-error" data-error="" role="alert"></p>
<button class="h-14 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg border-b-4 border-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-0 transition-all duration-150 disabled:opacity-50" data-start="" disabled="" type="button"><span class="material-symbols-outlined text-[22px]" style="font-variation-settings: 'FILL' 1;">play_arrow</span><span data-start-label="">Pick a drill first</span></button>
</div>

<!-- Live -->
<div class="hidden fixed inset-0 z-40 bg-black text-white overflow-hidden" data-view="run">
<video class="absolute inset-0 h-full w-full scale-x-[-1] object-cover" data-video="" muted="" playsinline=""></video>
<canvas class="pointer-events-none absolute inset-0 h-full w-full scale-x-[-1] object-cover" data-canvas=""></canvas>
<div class="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/70 to-transparent pointer-events-none"></div>
<div class="absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/80 to-transparent pointer-events-none"></div>

<div class="absolute inset-x-0 top-0 z-10 px-3 pt-3 flex items-start justify-between gap-2">
<div class="flex flex-col">
<span class="font-label-lg text-label-lg uppercase tracking-wider text-white/90" data-drill-name=""></span>
<span class="text-6xl font-extrabold leading-none tabular-nums drop-shadow" data-time="">0:00</span>
</div>
<div class="flex gap-2">
<button aria-label="Mute coach" aria-pressed="false" class="h-12 px-3 rounded-xl bg-white/20 backdrop-blur border-2 border-white/40 border-b-4 font-label-lg text-label-lg flex items-center gap-1.5 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-mute="" type="button"><span class="material-symbols-outlined text-[22px]" data-mute-icon="">volume_up</span><span data-mute-label="">Mute</span></button>
<button class="h-12 px-3 rounded-xl bg-error text-on-error border-b-4 border-error-dim font-label-lg text-label-lg flex items-center gap-1.5 active:translate-y-0.5 active:border-b-0 transition-all duration-150" data-end="" type="button"><span class="material-symbols-outlined text-[22px]" style="font-variation-settings: 'FILL' 1;">stop_circle</span>End</button>
</div>
</div>

<div class="absolute inset-x-0 bottom-0 px-3 pb-4 flex flex-col gap-2">
<div class="hidden self-center max-w-full rounded-xl bg-tertiary-fixed text-on-tertiary-fixed border-2 border-tertiary-fixed-dim border-b-4 px-3 py-1.5 font-label-lg text-label-lg flex items-center gap-2" data-cue="" role="status"><span class="material-symbols-outlined text-[20px]">tips_and_updates</span><span data-cue-text=""></span></div>
<div class="flex items-end gap-2">
<img alt="" class="w-12 h-12 rounded-full object-cover bg-surface-container-high border-2 border-white shrink-0" data-photo="" src="{{photo}}"/>
<div class="min-w-0 flex-1 bg-surface-container-lowest text-on-surface rounded-xl rounded-bl-sm border-2 border-outline-variant border-b-4 px-3 py-2 min-h-[48px]" aria-live="polite">
<p class="font-body-md text-body-md line-clamp-3" data-bubble="">Getting ready...</p>
</div>
</div>
<div class="grid grid-cols-3 gap-2">
<div class="rounded-xl bg-black/55 backdrop-blur border-2 border-white/25 border-b-4 px-2 py-2 text-center" data-counter-box="">
<div class="text-5xl font-extrabold leading-none tabular-nums" data-reps="">0</div>
<div class="font-label-md text-label-md uppercase tracking-wider text-white/80 mt-1" data-reps-label="">reps</div>
</div>
<div class="rounded-xl bg-black/55 backdrop-blur border-2 border-white/25 border-b-4 px-2 py-2 text-center">
<div class="text-5xl font-extrabold leading-none tabular-nums" data-pace="">0</div>
<div class="font-label-md text-label-md uppercase tracking-wider text-white/80 mt-1" data-pace-label="">per min</div>
</div>
<div class="rounded-xl bg-black/55 backdrop-blur border-2 border-white/25 border-b-4 px-2 py-2 text-center">
<div class="text-5xl font-extrabold leading-none tabular-nums" data-balance="">--</div>
<div class="font-label-md text-label-md uppercase tracking-wider text-white/80 mt-1">balance</div>
</div>
</div>
</div>

<!-- Loading and get-ready countdown -->
<div class="hidden absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-3 px-6 text-center" data-overlay="">
<p class="font-label-lg text-label-lg uppercase tracking-wider text-white/90" data-overlay-title=""></p>
<div class="text-[9rem] font-extrabold leading-none tabular-nums drop-shadow" data-overlay-big=""></div>
<p class="font-title-md text-title-md max-w-[300px]" data-overlay-sub=""></p>
</div>
</div>

<!-- Summary -->
<div class="hidden max-w-[412px] mx-auto min-h-[100dvh] flex flex-col px-4 pt-4 pb-8 gap-4" data-view="summary">
<header class="py-1 text-center">
<p class="font-label-md text-label-md uppercase tracking-wider text-on-surface-variant" data-sum-drill=""></p>
<h1 class="font-headline-sm text-headline-sm text-on-surface">Drill done, kidu!</h1>
</header>
<div class="grid grid-cols-3 gap-2">
<div class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-3 text-center"><div class="text-4xl font-extrabold tabular-nums text-primary" data-sum-reps="">0</div><div class="font-label-md text-label-md text-on-surface-variant uppercase" data-sum-reps-label="">reps</div></div>
<div class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-3 text-center"><div class="text-4xl font-extrabold tabular-nums text-primary" data-sum-pace="">0</div><div class="font-label-md text-label-md text-on-surface-variant uppercase" data-sum-pace-label="">best pace</div></div>
<div class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-3 text-center"><div class="text-4xl font-extrabold tabular-nums text-primary" data-sum-balance="">0</div><div class="font-label-md text-label-md text-on-surface-variant uppercase">balance</div></div>
</div>
<section class="flex gap-3 items-start rounded-xl border-2 border-primary-container border-b-4 bg-primary-fixed/40 p-3">
<img alt="" class="w-12 h-12 rounded-full object-cover bg-surface-container-high shrink-0" src="{{photo}}"/>
<p class="font-body-md text-body-md self-center" data-sum-line=""></p>
</section>
<h3 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">3 things to fix</h3>
<div class="flex flex-col gap-2" data-sum-fixes=""></div>
<button class="h-14 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg border-b-4 border-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-0 transition-all duration-150 disabled:opacity-50" data-save="" type="button"><span class="material-symbols-outlined text-[22px]">bookmark_add</span><span data-save-label="">Save and collect XP</span></button>
<div class="grid grid-cols-2 gap-3">
<button class="h-12 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 font-label-lg text-label-lg text-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-again="" type="button"><span class="material-symbols-outlined text-[20px]">replay</span>Another drill</button>
<button class="h-12 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 font-label-lg text-label-lg text-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-done="" type="button"><span class="material-symbols-outlined text-[20px]">home</span>Back home</button>
</div>
</div>
</div>
