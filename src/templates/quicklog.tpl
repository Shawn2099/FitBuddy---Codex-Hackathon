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
<section aria-label="Today's quick log counters" class="flex flex-wrap items-center justify-center gap-2 mt-3">
<div class="px-3 py-1.5 rounded-full bg-primary-fixed text-on-primary-fixed border-2 border-primary-container flex items-center gap-1.5 font-label-md text-label-md">
<span class="material-symbols-outlined text-base" data-icon="water_drop" data-weight="fill" style="font-variation-settings: 'FILL' 1;">water_drop</span>
<span>Water <span data-count="water">{{logs.water}}</span>/8</span>
</div>
<div class="px-3 py-1.5 rounded-full bg-secondary-fixed text-on-secondary-fixed border-2 border-secondary-fixed-dim flex items-center gap-1.5 font-label-md text-label-md">
<span class="material-symbols-outlined text-base" data-icon="emoji_food_beverage" data-weight="fill" style="font-variation-settings: 'FILL' 1;">emoji_food_beverage</span>
<span>Chai <span data-count="chai">{{logs.chai}}</span></span>
</div>
<div class="px-3 py-1.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed border-2 border-tertiary-fixed-dim flex items-center gap-1.5 font-label-md text-label-md">
<span class="material-symbols-outlined text-base" data-icon="bakery_dining" data-weight="fill" style="font-variation-settings: 'FILL' 1;">bakery_dining</span>
<span>Snacks <span data-count="snack">{{logs.snack}}</span></span>
</div>
<div class="px-3 py-1.5 rounded-full bg-surface-container-lowest text-on-surface border-2 border-outline-variant flex items-center gap-1.5 font-label-md text-label-md">
<span class="material-symbols-outlined text-base text-primary" data-icon="eco" data-weight="fill" style="font-variation-settings: 'FILL' 1;">eco</span>
<span>Fruit <span data-count="fruit">{{logs.fruit}}</span></span>
</div>
</section>
<section class="relative w-full h-[360px] my-auto flex items-center justify-center">
<div class="relative z-20 flex flex-col items-center pointer-events-none">
<div class="w-24 h-24 rounded-full border-4 border-surface-container-lowest bg-tertiary-fixed overflow-hidden shadow-md animate-wobble" data-buddy-head="">
<img alt="Your buddy" class="w-full h-full object-cover" src="{{photo}}"/>
</div>
<div class="-mt-2 w-16 h-12 rounded-t-2xl rounded-b-xl bg-primary-container border-2 border-on-primary-container border-b-4 flex flex-col items-center justify-center relative">
<div class="w-6 h-1.5 rounded-full bg-tertiary-fixed-dim mb-1"></div>
<span class="font-label-md text-label-md text-on-primary-container leading-none">FB</span>
<div class="absolute -left-2.5 top-2 w-3 h-5 rounded-full bg-primary-container border-2 border-on-primary-container -rotate-12"></div>
<div class="absolute -right-2.5 top-2 w-3 h-5 rounded-full bg-primary-container border-2 border-on-primary-container rotate-12"></div>
</div>
</div>
<button aria-label="Log water" class="quick-log-btn absolute top-1 left-7 w-[86px] h-[86px] rounded-full bg-primary-container text-on-primary border-2 border-on-primary-container border-b-4 flex flex-col items-center justify-center gap-0.5 active:translate-y-1 active:border-b-2 transition-all duration-150" data-ql-item="water" type="button"><span class="animate-pop-float absolute -top-2.5 -right-1 px-2 py-0.5 rounded-full bg-tertiary-fixed-dim text-on-tertiary-fixed border-2 border-tertiary font-label-md text-label-md shadow-sm hidden" data-plus="">+1</span>
<span class="material-symbols-outlined text-3xl" data-icon="local_drink" data-weight="fill" style="font-variation-settings: 'FILL' 1;">local_drink</span>
<span class="font-label-md text-label-md leading-none">Water</span>
</button>
<button aria-label="Log chai" class="quick-log-btn absolute top-1 right-7 w-[86px] h-[86px] rounded-full bg-secondary-container text-on-secondary border-2 border-secondary border-b-4 flex flex-col items-center justify-center gap-0.5 active:translate-y-1 active:border-b-2 transition-all duration-150" data-ql-item="chai" type="button"><span class="animate-pop-float absolute -top-2.5 -right-1 px-2 py-0.5 rounded-full bg-tertiary-fixed-dim text-on-tertiary-fixed border-2 border-tertiary font-label-md text-label-md shadow-sm hidden" data-plus="">+1</span>
<span class="material-symbols-outlined text-3xl" data-icon="emoji_food_beverage" data-weight="fill" style="font-variation-settings: 'FILL' 1;">emoji_food_beverage</span>
<span class="font-label-md text-label-md leading-none">Chai</span>
</button>
<button aria-label="Log snack" class="quick-log-btn absolute top-[132px] left-0 w-[86px] h-[86px] rounded-full bg-tertiary-fixed-dim text-on-tertiary-fixed border-2 border-tertiary border-b-4 flex flex-col items-center justify-center gap-0.5 active:translate-y-1 active:border-b-2 transition-all duration-150" data-ql-item="snack" type="button"><span class="animate-pop-float absolute -top-2.5 -right-1 px-2 py-0.5 rounded-full bg-tertiary-fixed-dim text-on-tertiary-fixed border-2 border-tertiary font-label-md text-label-md shadow-sm hidden" data-plus="">+1</span>
<span class="material-symbols-outlined text-3xl" data-icon="bakery_dining" data-weight="fill" style="font-variation-settings: 'FILL' 1;">bakery_dining</span>
<span class="font-label-md text-label-md leading-none">Snack</span>
</button>
<button aria-label="Log fruit" class="quick-log-btn absolute top-[132px] right-0 w-[86px] h-[86px] rounded-full bg-surface-container-lowest text-on-surface border-2 border-outline-variant border-b-4 flex flex-col items-center justify-center gap-0.5 active:translate-y-1 active:border-b-2 transition-all duration-150" data-ql-item="fruit" type="button"><span class="animate-pop-float absolute -top-2.5 -right-1 px-2 py-0.5 rounded-full bg-tertiary-fixed-dim text-on-tertiary-fixed border-2 border-tertiary font-label-md text-label-md shadow-sm hidden" data-plus="">+1</span>
<span class="material-symbols-outlined text-3xl text-primary" data-icon="eco" data-weight="fill" style="font-variation-settings: 'FILL' 1;">eco</span>
<span class="font-label-md text-label-md leading-none">Fruit</span>
</button>
<button aria-label="Log meal" class="quick-log-btn absolute bottom-1 left-7 w-[86px] h-[86px] rounded-full bg-surface-container-lowest text-on-surface border-2 border-outline-variant border-b-4 flex flex-col items-center justify-center gap-0.5 active:translate-y-1 active:border-b-2 transition-all duration-150" data-ql-item="meal" type="button"><span class="animate-pop-float absolute -top-2.5 -right-1 px-2 py-0.5 rounded-full bg-tertiary-fixed-dim text-on-tertiary-fixed border-2 border-tertiary font-label-md text-label-md shadow-sm hidden" data-plus="">+1</span>
<span class="material-symbols-outlined text-3xl text-secondary-container" data-icon="restaurant" data-weight="fill" style="font-variation-settings: 'FILL' 1;">restaurant</span>
<span class="font-label-md text-label-md leading-none">Meal</span>
</button>
<button aria-label="Log walk" class="quick-log-btn absolute bottom-1 right-7 w-[86px] h-[86px] rounded-full bg-primary-fixed text-on-primary-fixed border-2 border-primary border-b-4 flex flex-col items-center justify-center gap-0.5 active:translate-y-1 active:border-b-2 transition-all duration-150" data-ql-item="walk" type="button"><span class="animate-pop-float absolute -top-2.5 -right-1 px-2 py-0.5 rounded-full bg-tertiary-fixed-dim text-on-tertiary-fixed border-2 border-tertiary font-label-md text-label-md shadow-sm hidden" data-plus="">+1</span>
<span class="material-symbols-outlined text-3xl" data-icon="directions_walk" data-weight="fill" style="font-variation-settings: 'FILL' 1;">directions_walk</span>
<span class="font-label-md text-label-md leading-none">Walk</span>
</button>
</section>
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
