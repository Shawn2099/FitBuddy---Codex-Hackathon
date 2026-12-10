<div class="stitch-root bg-background text-on-background min-h-screen flex justify-center">
<main class="w-full max-w-[412px] min-h-screen flex flex-col justify-between px-5 pt-4 pb-6">
<div>
<header class="flex items-center gap-3 mb-6">
<button aria-label="Back" class="w-10 h-10 rounded-full bg-surface-container-lowest border-2 border-surface-variant border-b-4 flex items-center justify-center text-on-surface active:translate-y-0.5 active:border-b-2 transition-all" data-back="" type="button">
<span class="material-symbols-outlined text-xl" data-icon="arrow_back">arrow_back</span>
</button>
<div class="flex-1 flex items-center gap-2">
<div class="flex-1 grid grid-cols-3 gap-1.5">
<div class="h-3 rounded-full bg-primary"></div>
<div class="h-3 rounded-full bg-primary"></div>
<div class="h-3 rounded-full bg-primary"></div>
</div>
<span class="font-label font-extrabold text-sm text-primary ml-1">3/3</span>
</div>
</header>
<section class="flex items-center gap-4 mb-6">
<div class="relative flex-shrink-0 flex flex-col items-center">
<div class="w-16 h-16 rounded-full border-4 border-primary bg-tertiary-container overflow-hidden wobble-head z-10 shadow-sm" data-buddy-head="">
<img alt="Your buddy" class="w-full h-full object-cover" src="{{photo}}"/>
</div>
<div class="w-11 h-7 bg-primary rounded-t-xl rounded-b-lg -mt-2 border-2 border-primary-dim flex items-center justify-center">
<span class="w-2 h-2 rounded-full bg-tertiary-container"></span>
</div>
</div>
<div class="relative bg-surface-container-lowest border-2 border-surface-variant border-b-4 rounded-2xl px-4 py-3 flex-1">
<div class="absolute -left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 bg-surface-container-lowest border-l-2 border-b-2 border-surface-variant rotate-45"></div>
<p class="font-headline font-extrabold text-lg text-on-surface leading-snug" data-goal-q="">What's your goal, {{nameOrEda}}?</p>
</div>
</section>
<section class="mb-6">
<label class="block font-headline font-bold text-sm text-on-surface-variant mb-2" for="buddy-name">
          Your name
        </label>
<input autocomplete="given-name" class="w-full h-13 px-4 py-3 rounded-2xl bg-surface-container-lowest border-2 border-surface-variant border-b-4 font-body font-bold text-base text-on-surface focus:outline-none focus:border-primary transition-colors" data-name="" id="buddy-name" maxlength="24" placeholder="Your name" type="text" value="{{name}}"/>
</section>
<section class="mb-6">
<h2 class="font-headline font-bold text-sm text-on-surface-variant mb-3">
          Pick your main focus
        </h2>
<div class="grid grid-cols-2 gap-3" id="focus-grid">
<!--each:goals--><button class="focus-card relative flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-surface-container-lowest border-2 border-surface-variant border-b-4 text-on-surface active:translate-y-0.5 active:border-b-2 transition-all" data-goal="{{id}}" data-off="focus-card relative flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-surface-container-lowest border-2 border-surface-variant border-b-4 text-on-surface active:translate-y-0.5 active:border-b-2 transition-all" data-on="focus-card relative flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-primary-container/30 border-2 border-primary border-b-4 text-on-primary-container active:translate-y-0.5 active:border-b-2 transition-all" data-sel="{{on}}" type="button">
<span class="check-badge hidden absolute top-2.5 right-2.5 text-primary" data-off="check-badge hidden absolute top-2.5 right-2.5 text-primary" data-on="check-badge absolute top-2.5 right-2.5 text-primary">
<span class="material-symbols-outlined text-xl" data-icon="check_circle" data-weight="fill" style="font-variation-settings: 'FILL' 1;">check_circle</span>
</span>
<div class="w-12 h-12 rounded-full bg-surface-container-low flex items-center justify-center text-secondary" data-off="w-12 h-12 rounded-full bg-surface-container-low flex items-center justify-center text-secondary" data-on="w-12 h-12 rounded-full bg-primary-container flex items-center justify-center text-primary">
<span class="material-symbols-outlined text-3xl" data-icon="{{icon}}" data-weight="fill" style="font-variation-settings: 'FILL' 1;">{{icon}}</span>
</div>
<span class="font-headline font-extrabold text-sm">{{label}}</span>
</button><!--/each:goals-->
</div>
</section>
<section class="mb-6">
<h2 class="font-headline font-bold text-sm text-on-surface-variant mb-3">
          Daily goal
        </h2>
<div class="grid grid-cols-3 gap-2.5" id="goal-pills">
<!--each:dailies--><button class="goal-pill h-12 rounded-full bg-primary text-on-primary border-2 border-primary-dim border-b-4 font-headline font-extrabold text-sm active:translate-y-0.5 active:border-b-2 transition-all" data-minutes="{{minutes}}" data-off="goal-pill h-12 rounded-full bg-surface-container-lowest text-on-surface border-2 border-surface-variant border-b-4 font-headline font-extrabold text-sm active:translate-y-0.5 active:border-b-2 transition-all" data-on="goal-pill h-12 rounded-full bg-primary text-on-primary border-2 border-primary-dim border-b-4 font-headline font-extrabold text-sm active:translate-y-0.5 active:border-b-2 transition-all" data-sel="{{on}}" type="button">{{minutes}} min</button><!--/each:dailies-->
</div>
</section><section class="mb-6">
<label class="flex items-start gap-3 rounded-2xl bg-surface-container-lowest border-2 border-surface-variant border-b-4 p-4">
<input class="mt-1 size-5 shrink-0 accent-[#fe932c]" data-screen="" type="checkbox"/>
<span class="font-body text-sm text-on-surface"><b class="font-extrabold">Safety check:</b> I have chest pain, dizziness, a heart condition, recent surgery, or I'm pregnant. <span class="text-on-surface-variant">I'll keep things gentle. Please check with a doctor first.</span></span>
</label>
</section>
</div>
<div class="pt-2">
<button class="w-full h-14 rounded-2xl bg-primary text-on-primary border-b-4 border-primary-dim font-headline font-extrabold text-base tracking-wide flex items-center justify-center gap-2 active:translate-y-1 active:border-b-0 transition-all" data-finish="" type="button">
        LET'S GO!
      </button>
</div>
</main>
</div>
