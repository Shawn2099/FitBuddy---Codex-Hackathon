<div class="stitch-root bg-surface text-on-surface font-body-md text-body-md min-h-screen antialiased">
<div class="max-w-[412px] mx-auto min-h-screen flex flex-col px-4 pt-4 pb-28 gap-4">
<header class="flex items-center justify-between gap-2 py-1">
<button aria-label="Close" class="w-10 h-10 rounded-xl bg-surface-container-lowest border-2 border-surface-variant border-b-4 flex items-center justify-center text-on-surface-variant active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-close="" type="button">
<span class="material-symbols-outlined text-[22px]">close</span>
</button>
<h1 class="font-headline-sm text-headline-sm text-on-surface tracking-tight text-center">Snap your meal</h1>
<div class="w-10"></div>
</header>
<section class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-3 flex flex-col gap-3">
<div class="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-on-surface" data-stage="">
<video class="w-full h-full object-cover" data-video="" muted="" playsinline=""></video>
<img alt="Your meal" class="hidden w-full h-full object-cover absolute inset-0" data-preview=""/>
<div class="hidden absolute inset-0 bg-on-surface/70 flex flex-col items-center justify-center gap-2 text-white" data-busy="">
<span class="material-symbols-outlined text-[40px] animate-pulse" style="font-variation-settings: 'FILL' 1;">restaurant</span>
<p class="font-label-lg text-label-lg">Buddy is checking your plate...</p>
</div>
<p class="hidden absolute inset-0 flex items-center justify-center p-6 text-center text-white font-body-md text-body-md" data-cam-msg="">Camera is off. Pick a photo instead.</p>
</div>
<div class="grid grid-cols-[1fr_auto] gap-3">
<button class="h-14 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg uppercase tracking-wider border-b-4 border-primary active:translate-y-1 active:border-b-0 transition-all duration-150 flex items-center justify-center gap-2" data-shutter="" type="button">
<span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">photo_camera</span><span data-shutter-label="">Snap it</span>
</button>
<label class="h-14 px-4 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 text-primary font-label-lg text-label-lg flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5 active:border-b-2 transition-all duration-150">
<span class="material-symbols-outlined">image</span>Photo
<input accept="image/*" capture="environment" class="sr-only" data-file="" type="file"/>
</label>
</div>
</section>
<div aria-live="polite" class="scroll-mb-28" data-result=""></div>
<section>
<h2 class="font-title-md text-title-md text-on-surface mb-2 flex items-center justify-between"><span>Today's meals</span><span class="font-label-md text-label-md text-on-surface-variant" data-meals-total=""></span></h2>
<div class="flex flex-col gap-2" data-meals=""></div>
</section>
{{{tabbar}}}</div>
</div>
