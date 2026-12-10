<div class="stitch-root bg-inverse-surface text-on-background min-h-screen flex items-center justify-center overflow-hidden select-none">
<main class="relative w-full max-w-[430px] h-[100dvh] sm:h-[880px] sm:max-h-[92vh] sm:rounded-[32px] overflow-hidden bg-background shadow-2xl flex flex-col">
<section class="relative w-full h-[62%] shrink-0 overflow-hidden bg-inverse-surface rounded-b-[28px]">
<video class="absolute inset-0 h-full w-full scale-x-[-1] object-cover" data-video="" muted="" playsinline=""></video>
<canvas class="pointer-events-none absolute inset-0 h-full w-full scale-x-[-1] object-cover" data-canvas=""></canvas>
<div class="absolute inset-0 bg-gradient-to-b from-inverse-surface/60 via-transparent to-inverse-surface/60 pointer-events-none"></div>
<div class="absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-20 flex items-center gap-2">
<button aria-label="Close workout" class="w-11 h-11 rounded-full bg-surface-container-lowest/95 text-on-surface flex items-center justify-center border-2 border-surface-variant border-b-4 active:translate-y-1 active:border-b-2 transition-all duration-150 shadow-sm shrink-0" data-quit="" type="button">
<span class="material-symbols-outlined text-2xl font-bold" data-icon="close">close</span>
</button>
<div class="flex-1 min-w-0 flex flex-col items-center gap-1">
<div class="w-full h-4 bg-surface-container-lowest/25 backdrop-blur-sm rounded-full p-0.5 border border-surface-container-lowest/30 shadow-inner">
<div class="h-full bg-primary-container rounded-full border-b-2 border-primary transition-all duration-500" data-bar="" style="width:0%"></div>
</div>
<span class="text-xs font-extrabold tracking-wide text-surface-container-lowest drop-shadow" data-time=""></span>
</div>
<button aria-label="Voice coach" class="relative w-11 h-11 rounded-full bg-primary text-on-primary border-b-4 border-on-primary-fixed flex items-center justify-center active:translate-y-1 active:border-b-0 transition-all duration-150 shrink-0" data-mic="" type="button">
<span class="absolute inset-0 rounded-full bg-primary-container animate-mic-ripple pointer-events-none" data-mic-ripple=""></span>
<span class="material-symbols-outlined text-2xl relative z-10" data-icon="mic" data-mic-icon="" data-weight="fill" style="font-variation-settings: 'FILL' 1;">mic</span>
</button>
</div>
<div class="absolute left-3 top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] z-20 flex flex-col items-start gap-1.5" data-counter-box="">
<div class="bg-surface-container-lowest/95 rounded-2xl px-4 py-1.5 border-2 border-surface-variant border-b-4 flex items-baseline gap-1.5 shadow-md">
<span class="text-5xl font-black leading-none text-on-surface tracking-tight" data-count="">0</span>
<span class="text-on-surface-variant font-bold text-lg" data-target="">/ 0</span>
</div>
<span class="rounded-full bg-primary px-3 py-1 text-[11px] font-extrabold tracking-widest text-on-primary uppercase shadow-sm" data-ex-label=""></span>
</div>
<div class="absolute right-3 top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] z-20 flex flex-col items-end gap-1.5">
<div class="bg-inverse-surface/65 backdrop-blur-md border border-surface-container-lowest/20 rounded-full px-3 py-1 shadow-sm">
<span class="text-xs font-extrabold text-surface-container-lowest">{{hearts}}/5 ❤️</span>
</div>
<div class="bg-inverse-surface/65 backdrop-blur-md border border-surface-container-lowest/20 rounded-full px-3 py-1 flex items-center gap-1 shadow-sm">
<span class="material-symbols-outlined text-tertiary-fixed text-sm" data-icon="bolt" data-weight="fill" style="font-variation-settings: 'FILL' 1;">bolt</span>
<span class="text-xs font-extrabold text-tertiary-fixed" data-xp="">+0 XP</span>
</div>
</div>
<div class="absolute inset-x-3 bottom-3 z-20">
<div class="bg-surface-container-lowest/95 backdrop-blur-sm rounded-2xl px-3 py-2 border-2 border-surface-variant border-b-4 shadow-lg flex items-center gap-2.5">
<div class="w-8 h-8 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-xl" data-icon="tips_and_updates" data-tip-icon="">tips_and_updates</span>
</div>
<p class="min-w-0 flex-1 line-clamp-2 text-sm font-black leading-tight text-on-surface" data-tip="">Get ready…</p>
<span class="hidden" data-subtip=""></span>
</div>
</div>
<div class="absolute inset-0 z-30 flex items-center justify-center pointer-events-none" data-overlay-msg="">
<p class="rounded-2xl bg-inverse-surface/80 px-5 py-3 font-title-md text-title-md text-inverse-on-surface" data-overlay-text="">Starting camera…</p>
</div>
</section>
<section class="flex-1 min-h-0 flex flex-col gap-2.5 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
<div class="flex items-center gap-3 shrink-0">
<div class="w-11 h-11 rounded-full overflow-hidden border-[3px] border-primary-container bg-surface-container-lowest shadow-sm shrink-0 animate-wobble" data-buddy-head="">
<img alt="Your buddy" class="w-full h-full object-cover" src="{{photo}}"/>
</div>
<div class="min-w-0 flex-1 bg-surface-container-low text-on-surface rounded-2xl rounded-bl-sm px-3 py-1.5 border-2 border-surface-variant">
<p class="text-xs font-extrabold leading-snug truncate" data-buddy-say="">Ready, {{name}}?</p>
</div>
</div>
<div class="flex-1 min-h-0 overflow-y-auto space-y-2" data-list=""></div>
<div class="grid grid-cols-2 gap-3 shrink-0">
<button class="h-12 rounded-2xl bg-surface-container-lowest text-on-surface border-2 border-surface-variant border-b-4 active:translate-y-1 active:border-b-2 transition-all duration-150 font-label-lg text-label-lg uppercase flex items-center justify-center gap-1.5" data-skip="" type="button"><span class="material-symbols-outlined text-xl">skip_next</span><span>Skip</span></button>
<button class="h-12 rounded-2xl bg-secondary-container text-on-secondary border-2 border-secondary border-b-4 active:translate-y-1 active:border-b-2 transition-all duration-150 font-label-lg text-label-lg uppercase flex items-center justify-center gap-1.5" data-finish="" type="button"><span class="material-symbols-outlined text-xl" data-icon="flag">flag</span><span>Finish</span></button>
</div>
</section>
</main>
</div>
