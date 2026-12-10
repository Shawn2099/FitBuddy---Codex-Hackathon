<div class="stitch-root bg-background text-on-background min-h-screen flex justify-center">
<main class="w-full max-w-[412px] min-h-screen bg-background relative overflow-hidden flex flex-col justify-between px-5 pt-6 pb-8">
<div aria-hidden="true" class="pointer-events-none absolute top-0 left-0 w-full h-36 overflow-hidden z-0">
<span class="confetti-piece absolute top-2 left-[8%] w-3 h-3 rounded-sm bg-tertiary-container" style="animation-delay: 0s;"></span>
<span class="confetti-piece absolute top-4 left-[18%] w-2.5 h-4 rounded-full bg-primary-container" style="animation-delay: 0.4s;"></span>
<span class="confetti-piece absolute top-1 left-[29%] w-3 h-3 rotate-45 bg-secondary-container" style="animation-delay: 0.8s;"></span>
<span class="confetti-piece absolute top-5 left-[42%] w-2.5 h-2.5 rounded-full bg-tertiary-fixed-dim" style="animation-delay: 0.2s;"></span>
<span class="confetti-piece absolute top-2 left-[55%] w-3.5 h-2 rounded-sm bg-primary" style="animation-delay: 0.6s;"></span>
<span class="confetti-piece absolute top-4 left-[68%] w-3 h-3 rounded-full bg-secondary-fixed-dim" style="animation-delay: 1s;"></span>
<span class="confetti-piece absolute top-1 left-[80%] w-2.5 h-3.5 rounded-sm bg-tertiary-container" style="animation-delay: 0.3s;"></span>
<span class="confetti-piece absolute top-5 left-[90%] w-3 h-3 rotate-12 bg-primary-container" style="animation-delay: 0.7s;"></span>
</div>
<div class="relative z-10 flex flex-col items-center gap-5">
<div class="flex flex-col items-center text-center gap-1.5 mt-2">
<span class="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container font-label font-extrabold text-xs tracking-wide border-2 border-tertiary-fixed-dim"><span class="material-symbols-outlined text-base" style="font-variation-settings: 'FILL' 1;">celebration</span>{{kicker}}</span>
<h1 class="font-headline font-black text-3xl text-primary tracking-tight">{{headline}}</h1>
</div>
<div class="flex flex-col items-center text-center">
<div class="relative buddy-bounce">
<div class="w-40 h-40 rounded-full bg-primary-container/50 border-4 border-tertiary-container flex items-center justify-center overflow-hidden shadow-sm" data-buddy-head="">
<img alt="Your buddy" class="w-full h-full object-cover" src="{{photo}}"/>
</div>
<!--if:leveledUp--><div class="absolute -top-2 -right-1 w-10 h-10 rounded-full bg-tertiary-container border-2 border-tertiary-fixed-dim flex items-center justify-center text-on-tertiary-container">
<span class="material-symbols-outlined text-xl" style="font-variation-settings: 'FILL' 1;">workspace_premium</span>
</div><!--/if:leveledUp-->
</div>
<!--if:leveledUp--><p class="mt-3 font-headline font-black text-2xl text-on-surface tracking-tight">{{levelLine}}</p><!--/if:leveledUp-->
<p class="font-body font-bold text-base text-secondary">{{cheer}}</p>
</div>
<div class="w-full grid grid-cols-3 gap-2.5">
<div class="bg-surface-container-lowest rounded-2xl border-2 border-outline-variant border-b-4 p-3 flex flex-col items-center text-center gap-1">
<span class="material-symbols-outlined text-2xl text-tertiary-dim" style="font-variation-settings: 'FILL' 1;">diamond</span>
<span class="font-headline font-extrabold text-base text-on-surface leading-tight">+{{xpGain}}</span>
<span class="font-label font-bold text-xs text-on-surface-variant">XP</span>
</div>
<div class="bg-surface-container-lowest rounded-2xl border-2 border-outline-variant border-b-4 p-3 flex flex-col items-center text-center gap-1">
<span class="material-symbols-outlined text-2xl text-primary" style="font-variation-settings: 'FILL' 1;">fitness_center</span>
<span class="font-headline font-extrabold text-base text-on-surface leading-tight">{{reps}}</span>
<span class="font-label font-bold text-xs text-on-surface-variant">Reps</span>
</div>
<div class="bg-surface-container-lowest rounded-2xl border-2 border-outline-variant border-b-4 p-3 flex flex-col items-center text-center gap-1">
<span class="material-symbols-outlined text-2xl text-primary" style="font-variation-settings: 'FILL' 1;">check_circle</span>
<span class="font-headline font-extrabold text-base text-on-surface leading-tight">{{formScore}}%</span>
<span class="font-label font-bold text-xs text-on-surface-variant">Form clean</span>
</div>
</div>
<div class="w-full bg-surface-container-lowest rounded-2xl border-2 border-outline-variant border-b-4 p-4 flex flex-col gap-3">
<div class="flex items-center justify-between">
<div class="flex items-center gap-2.5">
<div class="w-10 h-10 rounded-xl bg-secondary-container flex items-center justify-center text-secondary">
<span class="material-symbols-outlined text-2xl" style="font-variation-settings: 'FILL' 1;">local_fire_department</span>
</div>
<div>
<p class="font-headline font-extrabold text-base text-on-surface leading-tight">{{streak}} day streak!</p>
<p class="font-body font-medium text-xs text-on-surface-variant">Keep the rhythm going</p>
</div>
</div>
</div>
<div class="grid grid-cols-7 gap-1.5 pt-1">
<!--each:week--><div class="flex flex-col items-center gap-1">
<span class="w-8 h-8 rounded-full bg-secondary-container text-secondary font-label font-extrabold text-xs flex items-center justify-center border-2 border-secondary-fixed-dim" data-off="w-8 h-8 rounded-full bg-surface-container text-on-surface-variant font-label font-bold text-xs flex items-center justify-center border-2 border-outline-variant" data-on="w-8 h-8 rounded-full bg-secondary-container text-secondary font-label font-extrabold text-xs flex items-center justify-center border-2 border-secondary-fixed-dim" data-sel="{{active}}">{{label}}</span>
</div><!--/each:week-->
</div>
</div>
<!--each:badges--><div class="w-full bg-tertiary-container/35 rounded-2xl border-2 border-tertiary-fixed-dim border-b-4 p-4 flex items-center gap-3.5">
<div class="w-12 h-12 rounded-2xl bg-tertiary-container border-2 border-tertiary-fixed-dim flex items-center justify-center text-on-tertiary-container shrink-0">
<span class="material-symbols-outlined text-3xl" data-icon="{{icon}}" style="font-variation-settings: 'FILL' 1;">{{icon}}</span>
</div>
<div class="flex flex-col">
<span class="font-label font-extrabold text-xs text-tertiary-dim tracking-wide">NEW BADGE UNLOCKED</span>
<span class="font-headline font-extrabold text-lg text-on-surface leading-tight">{{label}}</span>
</div>
</div><!--/each:badges-->
</div>
<div class="relative z-10 w-full flex flex-col items-center gap-2 mt-6">
<button class="w-full h-14 rounded-2xl bg-primary text-on-primary font-headline font-extrabold text-base tracking-wide border-b-4 border-on-primary-fixed active:translate-y-1 active:border-b-0 transition-all duration-150 flex items-center justify-center" data-continue="" type="button">CONTINUE</button>
<button class="w-full py-2.5 rounded-xl text-primary font-headline font-bold text-sm hover:bg-surface-container active:translate-y-0.5 transition-all duration-150 flex items-center justify-center gap-1.5" data-share="" type="button">
<span class="material-symbols-outlined text-lg">share</span>
        Share
      </button>
</div>
</main>
</div>
