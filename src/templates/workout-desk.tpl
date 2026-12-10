<div class="stitch-root bg-background text-on-background min-h-screen flex justify-center p-3 lg:p-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
<main class="w-full max-w-[1440px] flex flex-col lg:flex-row gap-3 lg:gap-6 h-[calc(100dvh-1.5rem)] lg:h-[calc(100dvh-3rem)]">
<section class="relative rounded-[24px] overflow-hidden border-2 border-surface-variant border-b-4 bg-inverse-surface shadow-sm w-full h-[60dvh] min-h-[320px] shrink-0 lg:h-full lg:min-h-0 lg:w-[65%]">
<video class="absolute inset-0 h-full w-full scale-x-[-1] object-cover" data-video="" muted="" playsinline=""></video>
<canvas class="pointer-events-none absolute inset-0 h-full w-full scale-x-[-1] object-cover" data-canvas=""></canvas>
<div class="absolute inset-0 bg-gradient-to-b from-on-background/40 via-transparent to-on-background/55 pointer-events-none"></div>
<div class="absolute top-3 left-3 right-3 z-20 flex items-center gap-2 lg:contents">
<button aria-label="Close workout" class="order-first lg:order-none lg:absolute lg:top-6 lg:right-6 w-11 h-11 lg:w-14 lg:h-14 shrink-0 rounded-full lg:rounded-[16px] bg-surface-container-lowest text-on-surface border-2 border-surface-variant border-b-4 flex items-center justify-center hover:bg-surface-container active:translate-y-1 active:border-b-2 transition-all duration-150" data-quit="">
<span class="material-symbols-outlined text-2xl">close</span>
</button>
<div class="flex-1 min-w-0 lg:absolute lg:top-6 lg:left-6 lg:right-24 bg-surface-container-lowest/95 backdrop-blur-sm rounded-[16px] px-3 py-2 lg:p-3 border-2 border-surface-variant border-b-4 flex items-center gap-2 lg:gap-4">
<div class="flex items-center gap-1.5 lg:gap-2 text-primary shrink-0">
<span class="material-symbols-outlined text-xl lg:text-2xl">timer</span>
<span class="font-title-md text-title-md text-on-surface whitespace-nowrap" data-time=""></span>
</div>
<div class="flex-1 h-3 lg:h-4 bg-surface-container rounded-full overflow-hidden border border-surface-variant">
<div class="h-full bg-primary-container rounded-full transition-all duration-300" data-bar="" style="width:0%"></div>
</div>
</div>
<button aria-label="Voice coach" class="lg:absolute lg:bottom-6 lg:right-6 h-11 w-11 lg:w-auto lg:h-14 lg:px-6 shrink-0 rounded-full lg:rounded-[16px] bg-primary-container text-on-primary border-2 border-primary border-b-4 flex items-center justify-center gap-2 font-label-lg text-label-lg uppercase active:translate-y-1 active:border-b-2 transition-all duration-150" data-mic="" type="button">
<span class="material-symbols-outlined text-2xl" data-mic-icon="">mic</span>
<span class="hidden lg:inline" data-mic-label="">VOICE ON</span>
</button>
</div>
<div class="absolute top-[4.25rem] left-3 right-3 lg:top-28 lg:left-6 lg:right-auto flex">
<div class="inline-flex max-w-full items-center gap-2 lg:gap-3 bg-secondary-container text-on-secondary px-3.5 py-2 lg:px-5 lg:py-3 rounded-[16px] border-2 border-secondary border-b-4" data-counter-box="">
<span class="material-symbols-outlined text-xl lg:text-2xl shrink-0">bolt</span>
<span class="font-headline-sm text-headline-sm tracking-wide truncate" data-counter=""></span>
</div>
</div>
<div class="absolute bottom-3 left-3 right-3 lg:bottom-6 lg:left-6 lg:right-auto lg:max-w-[calc(100%-13rem)] z-20">
<div class="bg-surface-container-lowest/95 backdrop-blur-sm rounded-[16px] lg:rounded-[20px] px-3 py-2 lg:px-5 lg:py-4 border-2 border-surface-variant border-b-4 flex items-center gap-3 lg:max-w-xl">
<div class="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-primary-fixed flex items-center justify-center text-on-primary-fixed shrink-0">
<span class="material-symbols-outlined text-lg lg:text-xl">tips_and_updates</span>
</div>
<div class="flex flex-col min-w-0"><p class="font-title-md text-title-md text-on-surface truncate lg:whitespace-normal" data-tip="">Get ready…</p><span class="hidden lg:block font-body-md text-body-md text-on-surface-variant" data-subtip=""></span></div>
</div>
</div>
<div class="absolute inset-0 z-30 flex items-center justify-center pointer-events-none" data-overlay-msg="">
<p class="rounded-2xl bg-inverse-surface/80 px-5 py-3 font-title-md text-title-md text-inverse-on-surface" data-overlay-text="">Starting camera…</p>
</div></section>
<aside class="flex-1 min-h-0 lg:h-full flex flex-col lg:justify-between gap-3 lg:gap-5 w-full lg:w-[35%]">
<div class="hidden lg:flex bg-surface-container-lowest rounded-[20px] p-6 border-2 border-surface-variant border-b-4 items-center gap-5">
<div class="relative w-24 h-28 shrink-0 flex flex-col items-center justify-end">
<div class="w-16 h-16 rounded-full overflow-hidden border-4 border-primary-container bg-primary-fixed z-10 animate-wobble shadow-sm" data-buddy-head="">
<img alt="Your buddy" class="w-full h-full object-cover object-top scale-150" src="{{photo}}"/>
</div>
<div class="w-12 h-11 -mt-2 bg-primary-container rounded-t-2xl rounded-b-xl border-2 border-primary flex flex-col items-center justify-center relative">
<span class="font-label-md text-label-md text-on-primary">FB</span>
<div class="absolute -left-2.5 top-2 w-3 h-5 bg-primary-container border-2 border-primary rounded-full rotate-12"></div>
<div class="absolute -right-2.5 top-2 w-3 h-5 bg-primary-container border-2 border-primary rounded-full -rotate-12"></div>
</div>
</div>
<div class="flex-1 bg-surface-container-low rounded-[16px] p-4 border-2 border-surface-variant relative">
<p class="font-headline-sm text-headline-sm text-on-surface" data-buddy-say="">Ready, {{name}}?</p>
<span class="inline-block mt-1 font-body-md text-body-md text-on-surface-variant" data-buddy-sub="">{{plan.title}}</span>
</div>
</div>
<div class="flex-1 min-h-0 overflow-y-auto bg-surface-container-lowest rounded-[20px] p-3 lg:p-6 border-2 border-surface-variant border-b-4 flex flex-col justify-between">
<div>
<div class="flex items-center justify-between mb-3 lg:mb-4">
<div class="flex items-center gap-2">
<span class="material-symbols-outlined text-primary text-2xl">format_list_bulleted</span>
<h2 class="font-headline-sm text-headline-sm text-on-surface">Up next</h2>
</div>
<div class="inline-flex items-center gap-1.5 bg-tertiary-fixed text-on-tertiary-fixed px-3.5 py-1.5 rounded-full border-2 border-tertiary-fixed-dim">
<span class="material-symbols-outlined text-lg text-tertiary">diamond</span>
<span class="font-label-lg text-label-lg" data-xp="">XP +0</span>
</div>
</div>
<div class="space-y-2 lg:space-y-3" data-list=""></div>
</div>
<div class="hidden lg:flex mt-4 pt-4 border-t-2 border-surface-container flex items-center gap-2.5 text-on-surface-variant">
<span class="material-symbols-outlined text-xl text-secondary-container">lightbulb</span>
<p class="font-body-md text-body-md">{{plan.reason}}</p>
</div>
</div>
<div class="grid grid-cols-2 lg:flex lg:flex-col gap-3 shrink-0"><button class="w-full h-12 lg:h-14 rounded-[16px] bg-surface-container-lowest text-on-surface border-2 border-surface-variant border-b-4 font-label-lg text-label-lg uppercase flex items-center justify-center gap-2 active:translate-y-1 active:border-b-2 transition-all duration-150" data-skip="" type="button"><span class="material-symbols-outlined text-2xl">skip_next</span><span>Skip this one</span></button><button class="w-full h-12 lg:h-14 rounded-[16px] bg-secondary-container text-on-secondary border-2 border-secondary border-b-4 font-label-lg text-label-lg uppercase flex items-center justify-center gap-2 active:translate-y-1 active:border-b-2 transition-all duration-150" data-finish="" type="button">
<span class="material-symbols-outlined text-2xl" data-icon="flag">flag</span>
<span>FINISH NOW</span>
</button></div>
</aside>
</main>
</div>
