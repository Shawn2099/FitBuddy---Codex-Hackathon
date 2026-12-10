<div aria-label="Quick log" aria-modal="true" class="fixed inset-0 z-[60] flex justify-center" role="dialog">
<div class="relative w-full max-w-[412px] min-h-screen overflow-hidden flex flex-col">
<div class="absolute inset-0 bg-on-background/65 backdrop-blur-[2px] z-10" data-ql-backdrop=""></div>
<main class="relative z-20 flex flex-col justify-between flex-1 px-5 pt-5 pb-6">
<header class="flex items-start justify-between gap-3">
<div class="pt-1">
<p class="font-label-md text-label-md text-primary-fixed uppercase tracking-wider mb-0.5">Quick Log</p>
<h1 class="font-headline-md text-headline-md text-on-primary leading-tight">Tap what you just had</h1>
</div>
<button aria-label="Close Quick Log" class="w-12 h-12 shrink-0 rounded-full bg-surface-container-lowest text-on-surface border-2 border-outline-variant border-b-4 flex items-center justify-center active:translate-y-1 active:border-b-2 transition-all duration-150" data-ql-close="">
<span class="material-symbols-outlined text-2xl" data-icon="close">close</span>
</button>
</header>
<section aria-label="Today's quick log counters" class="ql-pills"><div class="ql-pill" style="--tint:{{tint.water}}" title="Water today"><span aria-hidden="true" class="material-symbols-outlined">water_drop</span><span class="ql-pill-n"><span data-count="water">{{logs.water}}</span>/8</span></div><div class="ql-pill" style="--tint:{{tint.chai}}" title="Chai today"><span aria-hidden="true" class="material-symbols-outlined">local_cafe</span><span class="ql-pill-n"><span data-count="chai">{{logs.chai}}</span></span></div><div class="ql-pill" style="--tint:{{tint.snack}}" title="Snacks today"><span aria-hidden="true" class="material-symbols-outlined">cookie</span><span class="ql-pill-n"><span data-count="snack">{{logs.snack}}</span></span></div><div class="ql-pill" style="--tint:{{tint.fruit}}" title="Fruit today"><span aria-hidden="true" class="material-symbols-outlined">nutrition</span><span class="ql-pill-n"><span data-count="fruit">{{logs.fruit}}</span></span></div></section>
<section class="ql-ring" data-ql-ring=""><div class="ql-buddy"><div class="w-24 h-24 rounded-full border-4 border-surface-container-lowest bg-tertiary-fixed overflow-hidden shadow-md animate-wobble" data-buddy-head=""><img alt="Your buddy" class="w-full h-full object-cover" src="{{photo}}"/></div><div class="ql-buddy-body"><div class="w-6 h-1.5 rounded-full bg-tertiary-fixed-dim mb-1"></div><span class="font-label-md text-label-md text-on-primary-container leading-none">FB</span></div></div><button aria-label="Log water" class="ql-item" data-ql-item="water" style="--tint:{{tint.water}}" type="button"><span class="ql-disc"><span class="ql-chip"><span aria-hidden="true" class="material-symbols-outlined">water_drop</span></span><span class="ql-count" data-ql-badge="" hidden=""></span></span><span class="ql-label">Water</span></button><button aria-label="Log chai" class="ql-item" data-ql-item="chai" style="--tint:{{tint.chai}}" type="button"><span class="ql-disc"><span class="ql-chip"><span aria-hidden="true" class="material-symbols-outlined">local_cafe</span></span><span class="ql-count" data-ql-badge="" hidden=""></span></span><span class="ql-label">Chai</span></button><button aria-label="Log snack" class="ql-item" data-ql-item="snack" style="--tint:{{tint.snack}}" type="button"><span class="ql-disc"><span class="ql-chip"><span aria-hidden="true" class="material-symbols-outlined">cookie</span></span><span class="ql-count" data-ql-badge="" hidden=""></span></span><span class="ql-label">Snack</span></button><button aria-label="Log fruit" class="ql-item" data-ql-item="fruit" style="--tint:{{tint.fruit}}" type="button"><span class="ql-disc"><span class="ql-chip"><span aria-hidden="true" class="material-symbols-outlined">nutrition</span></span><span class="ql-count" data-ql-badge="" hidden=""></span></span><span class="ql-label">Fruit</span></button><button aria-label="Log meal" class="ql-item" data-ql-item="meal" style="--tint:{{tint.meal}}" type="button"><span class="ql-disc"><span class="ql-chip"><span aria-hidden="true" class="material-symbols-outlined">restaurant</span></span><span class="ql-count" data-ql-badge="" hidden=""></span></span><span class="ql-label">Meal</span></button><button aria-label="Log walk" class="ql-item" data-ql-item="walk" style="--tint:{{tint.walk}}" type="button"><span class="ql-disc"><span class="ql-chip"><span aria-hidden="true" class="material-symbols-outlined">directions_walk</span></span><span class="ql-count" data-ql-badge="" hidden=""></span></span><span class="ql-label">Walk</span></button></section>
<footer class="pt-2">
<div aria-live="polite" class="animate-toast w-full bg-surface-container-lowest rounded-xl px-4 py-3.5 border-2 border-outline-variant border-b-4 flex items-center justify-between gap-3 invisible" data-ql-toast="">
<div class="flex items-center gap-2.5">
<div class="w-9 h-9 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-xl" data-icon="celebration" data-weight="fill" style="font-variation-settings: 'FILL' 1;">celebration</span>
</div>
<p class="font-title-md text-title-md text-on-surface" data-ql-toast-text="">Poli! Hydrated</p>
</div>
<span class="px-3 py-1 rounded-full bg-tertiary-fixed-dim text-on-tertiary-fixed border-2 border-tertiary font-label-md text-label-md shrink-0" data-ql-toast-badge="">+5 HP</span>
</div>
</footer>
</main>
</div>
</div>
