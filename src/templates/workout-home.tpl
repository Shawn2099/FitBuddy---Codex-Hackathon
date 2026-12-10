<div class="stitch-root bg-inverse-surface text-on-surface min-h-screen flex items-center justify-center overflow-hidden select-none">
<main class="relative w-full max-w-[430px] h-[100dvh] sm:h-[880px] sm:max-h-[92vh] sm:rounded-[32px] overflow-hidden bg-inverse-surface shadow-2xl flex flex-col justify-between">
<video class="absolute inset-0 h-full w-full scale-x-[-1] object-cover" data-video="" muted="" playsinline=""></video>
<canvas class="pointer-events-none absolute inset-0 h-full w-full scale-x-[-1] object-cover" data-canvas=""></canvas>
<header class="relative z-20 pt-5 px-4 pb-6 bg-gradient-to-b from-inverse-surface/80 via-inverse-surface/45 to-transparent">
<div class="flex items-center justify-between gap-3">
<button aria-label="Close workout" class="w-11 h-11 rounded-full bg-surface-container-lowest/90 text-on-surface flex items-center justify-center border-2 border-surface-variant border-b-4 active:translate-y-1 active:border-b-2 transition-all duration-150 shadow-sm shrink-0" data-quit="" type="button">
<span class="material-symbols-outlined text-2xl font-bold" data-icon="close">close</span>
</button>
<div class="flex-1 flex flex-col items-center gap-1.5 px-1">
<div class="w-full h-5 bg-surface-container-lowest/25 backdrop-blur-sm rounded-full p-1 border border-surface-container-lowest/30 shadow-inner">
<div class="h-full bg-primary-container rounded-full border-b-2 border-primary transition-all duration-500" data-bar="" style="width:0%"></div>
</div>
<span class="text-xs font-extrabold tracking-wide text-surface-container-lowest drop-shadow-sm" data-time=""></span>
</div>
<div class="bg-surface-container-lowest rounded-2xl px-3.5 py-1.5 border-2 border-surface-variant border-b-4 flex flex-col items-center justify-center shadow-md shrink-0" data-counter-box="">
<div class="text-xl font-black leading-none text-on-surface tracking-tight"><span data-count="">0</span> <span class="text-on-surface-variant font-bold text-base" data-target="">/ 0</span>
</div>
<span class="text-[10px] font-extrabold tracking-widest text-primary uppercase mt-0.5" data-ex-label=""></span>
</div>
</div>
<div class="flex items-center justify-center gap-2.5 mt-3">
<div class="bg-inverse-surface/65 backdrop-blur-md border border-surface-container-lowest/20 rounded-full px-3.5 py-1 flex items-center gap-1.5 shadow-sm">
<span class="text-xs font-extrabold text-surface-container-lowest">{{hearts}}/5 ❤️</span>
</div>
<div class="bg-inverse-surface/65 backdrop-blur-md border border-surface-container-lowest/20 rounded-full px-3.5 py-1 flex items-center gap-1 shadow-sm">
<span class="material-symbols-outlined text-tertiary-fixed text-sm" data-icon="bolt" data-weight="fill" style="font-variation-settings: 'FILL' 1;">bolt</span>
<span class="text-xs font-extrabold text-tertiary-fixed" data-xp="">+0 XP</span>
</div>
</div>
</header>
<section class="relative z-20 px-4 pb-6 pt-10 bg-gradient-to-t from-inverse-surface/75 via-inverse-surface/30 to-transparent flex flex-col gap-3">
<div class="flex items-end gap-2.5 pl-1">
<div class="relative flex flex-col items-center animate-wobble shrink-0">
<div class="w-14 h-14 rounded-full overflow-hidden border-[3px] border-primary-container bg-surface-container-lowest shadow-md z-10" data-buddy-head="">
<img alt="Your buddy" class="w-full h-full object-cover" src="{{photo}}"/>
</div>
<div class="w-9 h-6 -mt-2 bg-primary rounded-t-xl rounded-b-lg border-2 border-primary-container flex items-center justify-center shadow-sm">
<div class="w-3 h-1 bg-tertiary-fixed rounded-full"></div>
</div>
</div>
<div class="relative bg-surface-container-lowest text-on-surface rounded-2xl rounded-bl-sm px-3.5 py-2.5 border-2 border-surface-variant border-b-4 shadow-md max-w-[230px] mb-2">
<p class="text-xs font-extrabold leading-snug text-on-surface" data-buddy-say="">Ready, {{name}}?</p>
</div>
</div>
<div class="bg-surface rounded-[20px] p-4 border-2 border-surface-variant border-b-4 shadow-lg flex items-center justify-between gap-3">
<div class="flex items-center gap-3.5">
<div class="w-12 h-12 rounded-2xl bg-secondary-container text-on-secondary-container border-b-4 border-secondary-fixed-dim flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-3xl font-bold" data-icon="tips_and_updates" data-tip-icon="">tips_and_updates</span>
</div>
<div class="flex flex-col">
<h2 class="text-lg font-black text-on-surface leading-tight" data-tip="">Get ready…</h2>
<p class="text-xs font-semibold text-on-surface-variant mt-0.5" data-subtip=""></p>
</div>
</div>
<button aria-label="Voice coach" class="relative w-12 h-12 rounded-2xl bg-primary text-on-primary border-b-4 border-on-primary-fixed flex items-center justify-center active:translate-y-1 active:border-b-0 transition-all duration-150 shrink-0" data-mic="" type="button">
<span class="absolute inset-0 rounded-2xl bg-primary-container animate-mic-ripple pointer-events-none" data-mic-ripple=""></span>
<span class="material-symbols-outlined text-2xl relative z-10" data-icon="mic" data-weight="fill" style="font-variation-settings: 'FILL' 1;">mic</span>
</button>
</div>
</section>
<div class="absolute inset-0 z-30 flex items-center justify-center pointer-events-none" data-overlay-msg="">
<p class="rounded-2xl bg-inverse-surface/80 px-5 py-3 font-title-md text-title-md text-inverse-on-surface" data-overlay-text="">Starting camera…</p>
</div></main>
</div>
