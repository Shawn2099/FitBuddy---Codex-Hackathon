<div class="stitch-root bg-background text-on-background min-h-screen flex justify-center">
<div class="w-full max-w-[412px] min-h-screen bg-background flex flex-col relative pb-28">
{{{topbar}}}
<main class="flex-1 px-5 pt-2 flex flex-col gap-5">
<h1 class="font-headline-md text-headline-md text-on-surface">Coach</h1>
<section class="flex flex-col gap-2.5" aria-label="Work out">
<h2 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">Work out</h2>
<a class="rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 p-4 flex items-center gap-3 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-hub="desk" href="#/setup?mode=desk&from=hub">
<span class="w-14 h-14 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-[32px]" style="font-variation-settings: 'FILL' 1;">laptop_mac</span></span>
<span class="flex-1 min-w-0 flex flex-col"><span class="font-title-md text-title-md text-on-surface">Office workout</span><span class="font-body-md text-body-md text-on-surface-variant">Seated moves facing your laptop. {{deskLine}}</span></span>
<span class="material-symbols-outlined text-on-surface-variant">chevron_right</span>
</a>
<a class="rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 p-4 flex items-center gap-3 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-hub="home" href="#/setup?mode=home&from=hub">
<span class="w-14 h-14 rounded-2xl bg-secondary-fixed text-secondary flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-[32px]" style="font-variation-settings: 'FILL' 1;">home</span></span>
<span class="flex-1 min-w-0 flex flex-col"><span class="font-title-md text-title-md text-on-surface">Home workout</span><span class="font-body-md text-body-md text-on-surface-variant">Full body, phone on the floor. {{homeLine}}</span></span>
<span class="material-symbols-outlined text-on-surface-variant">chevron_right</span>
</a>
</section>
<section class="flex flex-col gap-2.5" aria-label="Learn a sport">
<h2 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">Learn a sport</h2>
<a class="rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 p-4 flex items-center gap-3 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-hub="games" href="#/coach">
<span class="w-14 h-14 rounded-2xl bg-tertiary-fixed text-tertiary flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-[32px]" style="font-variation-settings: 'FILL' 1;">sports_soccer</span></span>
<span class="flex-1 min-w-0 flex flex-col"><span class="font-title-md text-title-md text-on-surface">Games coach</span><span class="font-body-md text-body-md text-on-surface-variant">Film 30 s of your game, get 3 fixes</span></span>
<span class="material-symbols-outlined text-on-surface-variant">chevron_right</span>
</a>
<a class="rounded-xl bg-secondary-container text-on-secondary-container border-b-4 border-secondary p-4 flex items-center gap-3 active:translate-y-0.5 active:border-b-0 transition-all duration-150" data-hub="drill" href="#/drill">
<span class="w-14 h-14 rounded-2xl bg-white/30 flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-[32px]" style="font-variation-settings: 'FILL' 1;">sensors</span></span>
<span class="flex-1 min-w-0 flex flex-col"><span class="font-title-md text-title-md">Live drill</span><span class="font-body-md text-body-md opacity-90">Practise now, buddy coaches you live</span></span>
<span class="material-symbols-outlined">chevron_right</span>
</a>
</section>
<section class="flex flex-col gap-2.5" aria-label="My plan" data-my-plan="">
<h2 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">My plan</h2>
<!--unless:hasPlan--><div class="rounded-xl bg-surface-container-lowest border-2 border-dashed border-outline-variant p-4 text-center" data-plan-empty="">
<p class="font-body-md text-body-md text-on-surface-variant">No plan yet. Film your game once and I will make you a 7-day drill plan.</p>
<a class="mt-3 h-12 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg border-b-4 border-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-0 transition-all duration-150" href="#/coach"><span class="material-symbols-outlined text-[20px]">videocam</span>Film my game</a>
</div><!--/unless:hasPlan-->
<!--if:hasPlan--><div class="rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 p-4 flex flex-col gap-3" data-plan-card="">
<p class="font-title-md text-title-md text-on-surface">{{plan.game}}: {{plan.doneCount}} of {{plan.total}} drills done</p>
<div class="flex gap-1.5" aria-hidden="true"><!--each:plan.days--><span class="flex-1 h-2.5 rounded-full {{cls}}"></span><!--/each:plan.days--></div>
<p class="font-body-md text-body-md text-on-surface-variant" data-plan-today-line="">{{plan.todayLine}}</p>
<!--if:plan.canStart--><a class="h-12 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg border-b-4 border-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-0 transition-all duration-150" data-plan-start="" href="#/coach?plan=today"><span class="material-symbols-outlined text-[20px]" style="font-variation-settings: 'FILL' 1;">play_arrow</span>Start today's drill</a><!--/if:plan.canStart-->
<!--unless:plan.canStart--><a class="h-11 rounded-xl bg-surface-container-lowest text-primary font-label-lg text-label-lg border-2 border-outline-variant border-b-4 flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150" href="#/coach?plan=today">See my plan</a><!--/unless:plan.canStart-->
</div><!--/if:hasPlan-->
<!--if:hasProgress--><div class="rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 p-4 flex flex-col gap-2" data-game-progress="">
<p class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Progress per game</p>
<!--each:progress--><div class="flex items-start gap-2" data-game-row=""><span class="material-symbols-outlined text-primary text-[20px]">trending_up</span><p class="font-body-md text-body-md text-on-surface"><b>{{game}}</b>: {{line}}</p></div><!--/each:progress-->
</div><!--/if:hasProgress-->
</section>
</main>
{{{tabbar}}}
</div>
</div>
