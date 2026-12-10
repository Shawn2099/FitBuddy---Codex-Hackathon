<div class="stitch-root bg-surface text-on-surface font-body-md text-body-md min-h-screen antialiased selection:bg-primary-fixed selection:text-on-primary-fixed">
<div class="max-w-[412px] mx-auto min-h-screen flex flex-col px-4 pt-4 pb-28 gap-4">
<header class="flex items-center justify-between gap-2 py-1">
<span aria-hidden="true" class="w-10 h-10"></span>
<h1 class="font-headline-sm text-headline-sm text-on-surface tracking-tight text-center">Progress</h1>
<div class="px-3 py-1.5 rounded-full bg-surface-container-lowest border-2 border-surface-variant font-label-md text-label-md text-on-surface-variant whitespace-nowrap">{{date}}</div>
</header>
{{{verdict}}}
<div data-health-card=""></div>
<section aria-label="Last 7 days" class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-4 flex flex-col gap-3" data-week-trend="">
<h2 class="font-title-md text-title-md text-on-surface">Last 7 days</h2>
<!--each:trend-->
<div class="flex flex-col gap-1.5" data-trend="{{key}}">
<div class="flex items-center justify-between"><span class="font-label-lg text-label-lg text-on-surface">{{label}}</span><span class="font-label-md text-label-md text-on-surface-variant">{{note}}</span></div>
<div class="flex items-end gap-1.5 h-12"><!--each:bars--><div class="flex-1 flex flex-col items-center justify-end gap-0.5 h-full"><div class="w-full rounded-md {{cls}}" style="height: {{h}}%;" title="{{tip}}"></div><span class="text-[10px] font-bold text-on-surface-variant leading-none">{{d}}</span></div><!--/each:bars--></div>
</div>
<!--/each:trend-->
</section>
<section aria-label="Future you" class="bg-surface-container-lowest rounded-xl border-2 border-secondary-container border-b-4 p-4 flex items-center gap-3">
<div class="w-12 h-12 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-[28px]" data-icon="auto_awesome" style="font-variation-settings: 'FILL' 1;">auto_awesome</span>
</div>
<div class="min-w-0 flex-1">
<div class="font-title-md text-title-md text-on-surface">Future you</div>
<div class="font-body-md text-body-md text-on-surface-variant">See you after 90 days of streak</div>
</div>
<a class="h-10 px-4 rounded-xl bg-secondary-container text-on-secondary font-label-lg text-label-lg border-b-4 border-secondary flex items-center active:translate-y-0.5 active:border-b-0 transition-all duration-150" data-future="" href="#/future">See</a>
</section>
<section class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-5 flex flex-col items-center text-center relative overflow-hidden">
<div class="w-full h-1.5 bg-tertiary-fixed-dim rounded-full mb-4 opacity-80"></div>
<div class="relative flex flex-col items-center mb-3">
<div class="wobble-head relative z-20 flex flex-col items-center">
<!--if:crown--><div class="bg-tertiary-fixed-dim border-2 border-tertiary text-on-tertiary-fixed px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm -mb-2.5 z-30">
<span class="material-symbols-outlined text-[16px]" data-icon="workspace_premium" style="font-variation-settings: 'FILL' 1;">workspace_premium</span>
</div><!--/if:crown-->
<div class="w-24 h-24 rounded-full border-4 border-primary-container bg-primary-fixed overflow-hidden shadow-sm" data-buddy-head="">
<img alt="Your buddy" class="w-full h-full object-cover" src="{{photo}}"/>
</div>
</div>
<div class="-mt-2 z-10 flex flex-col items-center">
<div class="w-14 h-11 bg-primary-container border-2 border-primary rounded-t-xl rounded-b-lg flex items-center justify-center relative">
<span class="font-label-md text-label-md text-on-primary">FB</span>
<div class="w-3 h-6 bg-primary-container border-2 border-primary rounded-full -left-3 top-1 absolute -rotate-12"></div>
<div class="w-3 h-6 bg-primary-container border-2 border-primary rounded-full -right-3 top-1 absolute rotate-12"></div>
</div>
<div class="flex gap-2.5 -mt-0.5">
<div class="w-3 h-3.5 bg-on-primary-fixed-variant rounded-b-md"></div>
<div class="w-3 h-3.5 bg-on-primary-fixed-variant rounded-b-md"></div>
</div>
</div>
</div>
<p class="font-title-md text-title-md text-on-surface mb-3">{{message}}</p>
<div class="flex items-center justify-center gap-2.5 flex-wrap">
<div class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-tertiary-fixed border-2 border-tertiary-container text-on-tertiary-fixed font-label-lg text-label-lg">
<span class="material-symbols-outlined text-[18px] text-tertiary" data-icon="diamond" style="font-variation-settings: 'FILL' 1;">diamond</span>
<span>XP +{{xp}} today</span>
</div>
<div class="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-secondary-fixed border-2 border-secondary-container text-on-secondary-fixed font-label-lg text-label-lg">
<span class="material-symbols-outlined text-[18px] text-secondary-container" data-icon="local_fire_department" style="font-variation-settings: 'FILL' 1;">local_fire_department</span>
<span>{{streak}}</span>
</div>
</div>
</section>
<section aria-label="Daily stats" class="grid grid-cols-2 gap-3">
<div class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-3.5 flex items-center gap-3">
<div class="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-on-surface-variant shrink-0">
<span class="material-symbols-outlined text-[24px]" data-icon="chair" style="font-variation-settings: 'FILL' 1;">chair</span>
</div>
<div>
<div class="font-title-md text-title-md text-on-surface">{{sat}}</div>
<div class="font-body-md text-body-md text-on-surface-variant">Sitting today</div>
</div>
</div>
<div class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-3.5 flex items-center gap-3">
<div class="w-10 h-10 rounded-xl bg-primary-fixed flex items-center justify-center text-primary shrink-0">
<span class="material-symbols-outlined text-[24px]" data-icon="accessibility_new" style="font-variation-settings: 'FILL' 1;">accessibility_new</span>
</div>
<div>
<div class="font-title-md text-title-md text-on-surface">{{breaks}}</div>
<div class="font-body-md text-body-md text-on-surface-variant">Sitting breaks</div>
</div>
</div>
<div class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-3.5 flex items-center gap-3">
<div class="w-10 h-10 rounded-xl bg-secondary-fixed flex items-center justify-center text-secondary shrink-0">
<span class="material-symbols-outlined text-[24px]" data-icon="fitness_center" style="font-variation-settings: 'FILL' 1;">fitness_center</span>
</div>
<div>
<div class="font-title-md text-title-md text-on-surface">{{reps}}</div>
<div class="font-body-md text-body-md text-on-surface-variant">Reps</div>
</div>
</div>
<div class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-3.5 flex flex-col justify-between gap-2">
<div class="flex items-center gap-3">
<div class="w-10 h-10 rounded-xl bg-primary-fixed flex items-center justify-center text-primary shrink-0">
<span class="material-symbols-outlined text-[24px]" data-icon="water_drop" style="font-variation-settings: 'FILL' 1;">water_drop</span>
</div>
<div>
<div class="font-title-md text-title-md text-on-surface">{{water}}/8</div>
<div class="font-body-md text-body-md text-on-surface-variant">Water</div>
</div>
</div>
<div class="w-full h-2.5 bg-surface-container rounded-full overflow-hidden border border-surface-variant">
<div class="h-full bg-primary-container rounded-full" style="width: {{waterPct}}%;"></div>
</div>
</div>
<div class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-3.5 flex items-center gap-3">
<div class="w-10 h-10 rounded-xl bg-tertiary-fixed flex items-center justify-center text-tertiary shrink-0">
<span class="material-symbols-outlined text-[24px]" data-icon="local_cafe" style="font-variation-settings: 'FILL' 1;">local_cafe</span>
</div>
<div>
<div class="font-title-md text-title-md text-on-surface">{{chai}}</div>
<div class="font-body-md text-body-md text-on-surface-variant">Chai</div>
</div>
</div>
<div class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-3.5 flex items-center gap-3">
<div class="w-10 h-10 rounded-xl bg-secondary-fixed flex items-center justify-center text-secondary shrink-0">
<span class="material-symbols-outlined text-[24px]" data-icon="cookie" style="font-variation-settings: 'FILL' 1;">cookie</span>
</div>
<div>
<div class="font-title-md text-title-md text-on-surface">{{snacks}}</div>
<div class="font-body-md text-body-md text-on-surface-variant">Snacks</div>
</div>
</div>
<div class="col-span-2 bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-3.5 flex items-center justify-between">
<div class="flex items-center gap-3">
<div class="w-10 h-10 rounded-xl bg-primary-fixed flex items-center justify-center text-primary shrink-0">
<span class="material-symbols-outlined text-[24px]" data-icon="eco" style="font-variation-settings: 'FILL' 1;">eco</span>
</div>
<div>
<div class="font-title-md text-title-md text-on-surface">Fruit {{fruit}}</div>
<div class="font-body-md text-body-md text-on-surface-variant">{{fruitNote}}</div>
</div>
</div>
<!--if:fruitDone--><span class="material-symbols-outlined text-[22px] text-primary" data-icon="check_circle" style="font-variation-settings: 'FILL' 1;">check_circle</span><!--/if:fruitDone-->
</div>
</section>
<section class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-4">
<div class="flex items-center justify-between mb-4">
<h2 class="font-title-md text-title-md text-on-surface">Day Timeline</h2>
<div class="flex items-center gap-3 font-label-md text-label-md text-on-surface-variant">
<span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-primary-container inline-block"></span>Water</span>
<span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-secondary-container inline-block"></span>Desk</span>
<span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-tertiary-fixed-dim inline-block"></span>Snack</span>
</div>
</div>
<div class="relative pt-6 pb-2 px-1">
<div class="w-full h-2.5 bg-surface-container rounded-full border border-surface-variant relative">
<!--each:timeline--><div class="absolute -top-6 -translate-x-1/2 flex flex-col items-center" style="left: {{pct}}%;" title="{{title}}">
<div class="w-6 h-6 rounded-full border-2 border-surface-container-lowest flex items-center justify-center shadow-sm {{bg}} {{fg}}">
<span class="material-symbols-outlined text-[14px]" data-icon="{{icon}}" style="font-variation-settings: 'FILL' 1;">{{icon}}</span>
</div>
</div><!--/each:timeline-->
</div>
<div class="flex justify-between items-center mt-2 font-label-md text-label-md text-on-surface-variant">
<span>8 AM</span>
<span>2 PM</span>
<span>8 PM</span>
</div>
</div>
</section>
<section class="bg-tertiary-fixed rounded-xl border-2 border-tertiary-container border-b-4 p-4 flex items-start gap-3">
<div class="w-10 h-10 rounded-xl bg-tertiary-fixed-dim border border-tertiary-container flex items-center justify-center text-on-tertiary-fixed shrink-0">
<span class="material-symbols-outlined text-[22px]" data-icon="auto_awesome" style="font-variation-settings: 'FILL' 1;">auto_awesome</span>
</div>
<p class="font-body-md text-body-md text-on-tertiary-fixed font-medium leading-relaxed">{{insight}}</p>
</section>
<footer class="mt-2 flex flex-col items-center gap-3">
<button class="w-full h-14 rounded-xl bg-primary-container border-b-4 border-primary text-on-primary font-label-lg text-label-lg flex items-center justify-center active:translate-y-1 active:border-b-0 transition-all duration-150" data-close="" type="button">
        GOT IT
      </button>
<button class="inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-primary font-label-lg text-label-lg hover:bg-surface-container active:translate-y-0.5 transition-all duration-150" data-share="" type="button">
<span class="material-symbols-outlined text-[20px]" data-icon="share">share</span>
<span>Share my day</span>
</button>
</footer>
</div>
{{{tabbar}}}</div>
