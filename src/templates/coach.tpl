<div class="stitch-root bg-surface text-on-surface font-body-md text-body-md min-h-screen antialiased">
<div class="max-w-[412px] mx-auto min-h-screen flex flex-col px-4 pt-4 pb-28 gap-4">
<header class="flex items-center justify-between gap-2 py-1">
<button aria-label="Close" class="w-10 h-10 rounded-xl bg-surface-container-lowest border-2 border-surface-variant border-b-4 flex items-center justify-center text-on-surface-variant active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-close="" type="button">
<span class="material-symbols-outlined text-[22px]">close</span>
</button>
<h1 class="font-headline-sm text-headline-sm text-on-surface tracking-tight text-center">Games coach</h1>
<div class="w-10"></div>
</header>

<div class="flex flex-col gap-4" data-pick="">
<a class="rounded-xl bg-secondary-container text-on-secondary-container border-b-4 border-secondary px-4 py-3 flex items-center gap-3 active:translate-y-0.5 active:border-b-0 transition-all duration-150" data-live-drill="" href="#/drill"><span class="material-symbols-outlined text-[32px]" style="font-variation-settings: 'FILL' 1;">sensors</span><span class="flex flex-col"><span class="font-label-lg text-label-lg">Live drill</span><span class="font-body-md text-body-md">Practise now, buddy coaches you live</span></span><span class="material-symbols-outlined ml-auto">chevron_right</span></a>
<h2 class="font-headline-sm text-headline-sm text-on-surface text-center">Show me your game, machane</h2>
<section class="flex flex-col gap-2">
<h3 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">1. Pick your game</h3>
<div class="grid grid-cols-3 gap-2" data-games=""></div>
<input aria-label="Type your game" class="hidden h-12 rounded-xl border-2 border-outline-variant bg-surface-container-lowest px-3 font-body-md text-body-md" data-other="" maxlength="40" placeholder="Type your game, e.g. carrom" type="text"/>
</section>
<section class="flex flex-col gap-2">
<h3 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">2. What do you want to improve? (optional)</h3>
<input aria-label="What do you want to improve" class="h-12 rounded-xl border-2 border-outline-variant bg-surface-container-lowest px-3 font-body-md text-body-md" data-goal="" maxlength="120" placeholder="my cover drive, first touch..." type="text"/>
</section>
<section class="flex flex-col gap-2">
<h3 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">3. Add a video (up to 60 s)</h3>
<label class="h-14 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg border-b-4 border-primary flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5 active:border-b-0 transition-all duration-150">
<span class="material-symbols-outlined text-[22px]" style="font-variation-settings: 'FILL' 1;">videocam</span>
<span data-file-label="">Record or pick a video</span>
<input accept="video/*" capture="environment" class="sr-only" data-file="" type="file"/>
</label>
<div class="hidden rounded-xl overflow-hidden border-2 border-surface-variant bg-black" data-preview-wrap="">
<video class="w-full max-h-72 block" controls="" data-preview="" muted="" playsinline=""></video>
</div>
<p class="font-body-md text-body-md text-on-surface-variant">Film the whole body, from the side or front, in good light. We look at the first 30 seconds. Only a few photos and numbers go to OpenAI, never the video.</p>
</section>
<p class="hidden font-body-md text-body-md text-error" data-error="" role="alert"></p>
<button class="h-14 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg border-b-4 border-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-0 transition-all duration-150 disabled:opacity-50" data-analyse="" disabled="" type="button"><span class="material-symbols-outlined text-[22px]" style="font-variation-settings: 'FILL' 1;">sports</span><span data-analyse-label="">Pick a game first</span></button>
<section class="hidden flex flex-col gap-2" data-progress-wrap="">
<h3 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">Your progress</h3>
<div class="flex flex-col gap-2" data-progress=""></div>
</section>
<section class="hidden flex flex-col gap-2" data-history-wrap="">
<h3 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">Your last sessions</h3>
<div class="flex flex-col gap-2" data-history=""></div>
</section>
</div>

<div class="hidden flex flex-col gap-4" data-plan-today=""></div>

<div class="hidden flex flex-col items-center gap-4 text-center py-8" data-busy="" aria-live="polite">
<div data-buddy-slot=""></div>
<p class="font-title-md text-title-md text-on-surface" data-busy-title="">Watching your game...</p>
<div class="w-full h-4 rounded-full bg-surface-container overflow-hidden border-2 border-surface-variant"><div class="h-full bg-primary-container transition-all duration-300" data-bar="" style="width: 0%"></div></div>
<p class="font-body-md text-body-md text-on-surface-variant" data-tip=""></p>
<p class="font-body-md text-body-md text-on-surface-variant">Takes 15 to 60 seconds</p>
</div>

<div class="hidden flex flex-col gap-4" data-result=""></div>
</div>
{{{tabbar}}}</div>
