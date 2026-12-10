<div class="stitch-root bg-background text-on-background min-h-screen flex justify-center">
<div class="w-full max-w-[412px] min-h-screen flex flex-col px-5 pt-4 pb-8 relative overflow-x-hidden">
<header class="flex items-center justify-between gap-3 mb-5">
<button aria-label="Back" class="w-11 h-11 rounded-xl bg-surface-container-lowest border-2 border-surface-variant border-b-4 flex items-center justify-center text-on-surface active:translate-y-1 active:border-b-2 transition-all duration-150" data-back="" type="button">
<span class="material-symbols-outlined text-on-surface">arrow_back</span>
</button>
<div aria-valuemax="3" aria-valuemin="1" aria-valuenow="2" class="flex-1 flex items-center gap-1.5" role="progressbar">
<div class="h-3 flex-1 rounded-full bg-primary-container border-b-2 border-primary"></div>
<div class="h-3 flex-1 rounded-full bg-primary-container border-b-2 border-primary"></div>
<div class="h-3 flex-1 rounded-full bg-surface-variant border-b-2 border-outline-variant"></div>
</div>
<span class="px-3 py-1.5 rounded-full bg-surface-container-lowest border-2 border-surface-variant font-label-md text-label-md text-primary">2/3</span>
</header>
<section class="relative flex items-start justify-between mb-6 pt-1">
<div class="pr-24">
<h1 class="font-headline-md text-headline-md text-on-surface tracking-tight">About your day</h1>
<p class="font-body-md text-body-md text-on-surface-variant mt-1">
          Tell us your daily scene, machane. Zero guilt!
        </p>
</div>
<div class="absolute -right-2 -top-1 flex flex-col items-end pointer-events-none select-none">
<div class="bg-surface-container-lowest border-2 border-surface-variant border-b-4 rounded-xl px-2.5 py-1 mb-1 mr-10 relative shadow-sm">
<span class="font-label-md text-label-md text-secondary">No judging!</span>
<div class="w-2.5 h-2.5 bg-surface-container-lowest border-r-2 border-b-2 border-surface-variant rotate-45 absolute -bottom-1.5 right-3"></div>
</div>
<div class="flex flex-col items-center mr-1">
<div class="wobble-head w-14 h-14 rounded-full border-3 border-primary bg-primary-fixed overflow-hidden z-10 shadow-sm">
<img class="w-full h-full object-cover" data-alt="A cheerful, friendly young South Asian person smiling warmly for a casual selfie portrait, bright natural indoor lighting, clean coconut-cream and teal background tones, playful modern mobile app avatar style, crisp circular headshot." src="/stitch/onboarding-about-65dc1782.jpg"/>
</div>
<div class="w-10 h-6 bg-primary-container border-2 border-primary rounded-t-xl -mt-2 flex items-center justify-center">
<div class="w-3 h-1 rounded-full bg-tertiary-fixed-dim"></div>
</div>
</div>
</div>
</section>
<main class="flex-1 flex flex-col gap-5">
<section class="bg-surface-container-lowest rounded-[20px] border-2 border-surface-variant border-b-4 p-4">
<h2 class="font-title-md text-title-md text-on-surface mb-3 flex items-center gap-2">
<span class="material-symbols-outlined text-primary" style="font-variation-settings: 'FILL' 1;">work</span>
          What do you do?
        </h2>
<div class="flex flex-wrap gap-2.5" id="role-chips">
<!--each:jobs--><button class="role-chip flex items-center gap-2 px-3.5 py-2.5 rounded-xl border-2 border-b-4 bg-primary-fixed border-primary text-on-primary-fixed font-label-lg text-label-lg active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-job="{{id}}" data-off="role-chip flex items-center gap-2 px-3.5 py-2.5 rounded-xl border-2 border-b-4 bg-surface-container-low border-surface-variant text-on-surface font-label-lg text-label-lg active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-on="role-chip flex items-center gap-2 px-3.5 py-2.5 rounded-xl border-2 border-b-4 bg-primary-fixed border-primary text-on-primary-fixed font-label-lg text-label-lg active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-sel="{{on}}" type="button">
<span class="material-symbols-outlined text-primary text-[20px]" data-icon="{{icon}}" data-off="material-symbols-outlined text-on-surface-variant text-[20px]" data-on="material-symbols-outlined text-primary text-[20px]" style="font-variation-settings: 'FILL' 1;">{{icon}}</span>
<span>{{label}}</span>
<span class="material-symbols-outlined text-primary text-[18px] check-icon" data-off="material-symbols-outlined text-primary text-[18px] check-icon hidden" data-on="material-symbols-outlined text-primary text-[18px] check-icon" style="font-variation-settings: 'FILL' 1;">check_circle</span>
</button><!--/each:jobs-->
</div>
</section>
<section class="bg-surface-container-lowest rounded-[20px] border-2 border-surface-variant border-b-4 p-4">
<div class="flex items-center justify-between mb-3">
<h2 class="font-title-md text-title-md text-on-surface flex items-center gap-2">
<span class="material-symbols-outlined text-primary" style="font-variation-settings: 'FILL' 1;">chair</span>
            Hours sitting a day
          </h2>
<span class="px-3 py-1 rounded-xl bg-tertiary-fixed border-2 border-tertiary-fixed-dim font-title-md text-title-md text-on-tertiary-fixed" data-hours-label="">{{hours}} hrs</span>
</div>
<div class="px-1 pt-1">
<input aria-label="Hours sitting a day" class="chunky-slider" data-hours="" max="16" min="1" type="range" value="{{hours}}"/>
<div class="flex justify-between mt-2 font-label-md text-label-md text-on-surface-variant">
<span>1 hr</span>
<span>8 hrs</span>
<span>16 hrs</span>
</div>
</div>
</section>
<section class="bg-surface-container-lowest rounded-[20px] border-2 border-surface-variant border-b-4 p-4">
<div class="flex items-center justify-between mb-2">
<h2 class="font-title-md text-title-md text-on-surface flex items-center gap-2">
<span class="material-symbols-outlined text-secondary-container" style="font-variation-settings: 'FILL' 1;">accessibility_new</span>
            Anything aching?
          </h2>
<span class="font-label-md text-label-md text-on-surface-variant">Tap hotspots</span>
</div>
<div class="relative w-full h-[250px] bg-surface-container-low rounded-xl border-2 border-surface-variant flex items-center justify-center overflow-hidden">
<div class="relative flex flex-col items-center">
<div class="w-12 h-12 rounded-full bg-surface-container-lowest border-2 border-outline-variant"></div>
<div class="w-4 h-3 bg-surface-container-lowest border-x-2 border-outline-variant"></div>
<div class="relative flex items-start justify-center">
<div class="w-4 h-20 rounded-full bg-surface-container-lowest border-2 border-outline-variant -mr-1 mt-1 rotate-12"></div>
<div class="w-16 h-24 rounded-2xl bg-surface-container-lowest border-2 border-outline-variant z-10"></div>
<div class="w-4 h-20 rounded-full bg-surface-container-lowest border-2 border-outline-variant -ml-1 mt-1 -rotate-12"></div>
</div>
<div class="flex gap-2 -mt-1">
<div class="w-5 h-20 rounded-b-xl bg-surface-container-lowest border-2 border-outline-variant"></div>
<div class="w-5 h-20 rounded-b-xl bg-surface-container-lowest border-2 border-outline-variant"></div>
</div>
</div>
<button class="ache-hotspot absolute top-[22px] left-[22px] flex items-center gap-1.5 group" data-pain="eyes" data-sel="{{pain.eyes}}" type="button">
<span class="hotspot-dot relative w-6 h-6 rounded-full bg-surface-container-lowest border-2 border-outline flex items-center justify-center transition-all" data-off="hotspot-dot relative w-6 h-6 rounded-full bg-surface-container-lowest border-2 border-outline flex items-center justify-center transition-all" data-on="hotspot-dot hotspot-glow relative w-6 h-6 rounded-full bg-secondary-container border-2 border-secondary flex items-center justify-center transition-all">
<span class="w-2.5 h-2.5 rounded-full bg-outline" data-off="w-2.5 h-2.5 rounded-full bg-outline" data-on="w-2.5 h-2.5 rounded-full bg-on-secondary relative z-10"></span>
</span>
<span class="hotspot-label px-2.5 py-0.5 rounded-full bg-surface-container-lowest border-2 border-surface-variant font-label-md text-label-md text-on-surface" data-off="hotspot-label px-2.5 py-0.5 rounded-full bg-surface-container-lowest border-2 border-surface-variant font-label-md text-label-md text-on-surface" data-on="hotspot-label px-2.5 py-0.5 rounded-full bg-secondary-fixed border-2 border-secondary-container font-label-md text-label-md text-on-secondary-container">
              Eyes
            </span>
</button>
<button class="ache-hotspot absolute top-[54px] right-[24px] flex items-center gap-1.5 group" data-pain="neck" data-sel="{{pain.neck}}" type="button">
<span class="hotspot-label px-2.5 py-0.5 rounded-full bg-secondary-fixed border-2 border-secondary-container font-label-md text-label-md text-on-secondary-container" data-off="hotspot-label px-2.5 py-0.5 rounded-full bg-surface-container-lowest border-2 border-surface-variant font-label-md text-label-md text-on-surface" data-on="hotspot-label px-2.5 py-0.5 rounded-full bg-secondary-fixed border-2 border-secondary-container font-label-md text-label-md text-on-secondary-container">
              Neck
            </span>
<span class="hotspot-dot hotspot-glow relative w-6 h-6 rounded-full bg-secondary-container border-2 border-secondary flex items-center justify-center transition-all" data-off="hotspot-dot relative w-6 h-6 rounded-full bg-surface-container-lowest border-2 border-outline flex items-center justify-center transition-all" data-on="hotspot-dot hotspot-glow relative w-6 h-6 rounded-full bg-secondary-container border-2 border-secondary flex items-center justify-center transition-all">
<span class="w-2.5 h-2.5 rounded-full bg-on-secondary relative z-10" data-off="w-2.5 h-2.5 rounded-full bg-outline" data-on="w-2.5 h-2.5 rounded-full bg-on-secondary relative z-10"></span>
</span>
</button>
<button class="ache-hotspot absolute z-20 top-[98px] left-[10px] flex flex-row-reverse items-center gap-1.5 group" data-pain="upperBack" data-sel="{{pain.upperBack}}" type="button">
<span class="hotspot-dot relative w-6 h-6 rounded-full bg-surface-container-lowest border-2 border-outline flex items-center justify-center transition-all" data-off="hotspot-dot relative w-6 h-6 rounded-full bg-surface-container-lowest border-2 border-outline flex items-center justify-center transition-all" data-on="hotspot-dot hotspot-glow relative w-6 h-6 rounded-full bg-secondary-container border-2 border-secondary flex items-center justify-center transition-all">
<span class="w-2.5 h-2.5 rounded-full bg-outline" data-off="w-2.5 h-2.5 rounded-full bg-outline" data-on="w-2.5 h-2.5 rounded-full bg-on-secondary relative z-10"></span>
</span>
<span class="hotspot-label px-2.5 py-0.5 rounded-full bg-surface-container-lowest border-2 border-surface-variant font-label-md text-label-md text-on-surface" data-off="hotspot-label px-2.5 py-0.5 rounded-full bg-surface-container-lowest border-2 border-surface-variant font-label-md text-label-md text-on-surface" data-on="hotspot-label px-2.5 py-0.5 rounded-full bg-secondary-fixed border-2 border-secondary-container font-label-md text-label-md text-on-secondary-container">
              Upper back
            </span>
</button>
<button class="ache-hotspot absolute z-20 top-[134px] right-[10px] flex flex-row-reverse items-center gap-1.5 group" data-pain="lowerBack" data-sel="{{pain.lowerBack}}" type="button">
<span class="hotspot-label px-2.5 py-0.5 rounded-full bg-secondary-fixed border-2 border-secondary-container font-label-md text-label-md text-on-secondary-container" data-off="hotspot-label px-2.5 py-0.5 rounded-full bg-surface-container-lowest border-2 border-surface-variant font-label-md text-label-md text-on-surface" data-on="hotspot-label px-2.5 py-0.5 rounded-full bg-secondary-fixed border-2 border-secondary-container font-label-md text-label-md text-on-secondary-container">
              Lower back
            </span>
<span class="hotspot-dot hotspot-glow relative w-6 h-6 rounded-full bg-secondary-container border-2 border-secondary flex items-center justify-center transition-all" data-off="hotspot-dot relative w-6 h-6 rounded-full bg-surface-container-lowest border-2 border-outline flex items-center justify-center transition-all" data-on="hotspot-dot hotspot-glow relative w-6 h-6 rounded-full bg-secondary-container border-2 border-secondary flex items-center justify-center transition-all">
<span class="w-2.5 h-2.5 rounded-full bg-on-secondary relative z-10" data-off="w-2.5 h-2.5 rounded-full bg-outline" data-on="w-2.5 h-2.5 rounded-full bg-on-secondary relative z-10"></span>
</span>
</button>
<button class="ache-hotspot absolute bottom-[32px] left-[22px] flex items-center gap-1.5 group" data-pain="wrists" data-sel="{{pain.wrists}}" type="button">
<span class="hotspot-dot relative w-6 h-6 rounded-full bg-surface-container-lowest border-2 border-outline flex items-center justify-center transition-all" data-off="hotspot-dot relative w-6 h-6 rounded-full bg-surface-container-lowest border-2 border-outline flex items-center justify-center transition-all" data-on="hotspot-dot hotspot-glow relative w-6 h-6 rounded-full bg-secondary-container border-2 border-secondary flex items-center justify-center transition-all">
<span class="w-2.5 h-2.5 rounded-full bg-outline" data-off="w-2.5 h-2.5 rounded-full bg-outline" data-on="w-2.5 h-2.5 rounded-full bg-on-secondary relative z-10"></span>
</span>
<span class="hotspot-label px-2.5 py-0.5 rounded-full bg-surface-container-lowest border-2 border-surface-variant font-label-md text-label-md text-on-surface" data-off="hotspot-label px-2.5 py-0.5 rounded-full bg-surface-container-lowest border-2 border-surface-variant font-label-md text-label-md text-on-surface" data-on="hotspot-label px-2.5 py-0.5 rounded-full bg-secondary-fixed border-2 border-secondary-container font-label-md text-label-md text-on-secondary-container">
              Wrists
            </span>
</button>
</div>
</section>
<section class="bg-surface-container-lowest rounded-[20px] border-2 border-surface-variant border-b-4 p-4">
<h2 class="font-title-md text-title-md text-on-surface mb-3 flex items-center gap-2">
<span class="material-symbols-outlined text-primary" style="font-variation-settings: 'FILL' 1;">bolt</span>
          Fitness level
        </h2>
<div class="grid grid-cols-3 gap-2" id="fitness-pills">
<!--each:levels--><button class="fitness-pill py-2.5 px-2 rounded-xl border-2 border-b-4 bg-surface-container-low border-surface-variant text-on-surface font-label-md text-label-md text-center active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-level="{{id}}" data-off="fitness-pill py-2.5 px-2 rounded-xl border-2 border-b-4 bg-surface-container-low border-surface-variant text-on-surface font-label-md text-label-md text-center active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-on="fitness-pill py-2.5 px-2 rounded-xl border-2 border-b-4 bg-primary-fixed border-primary text-on-primary-fixed font-label-md text-label-md text-center active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-sel="{{on}}" type="button">{{label}}</button><!--/each:levels-->
</div>
</section>
</main>
<footer class="mt-6">
<button class="w-full h-[56px] rounded-[16px] bg-primary-container border-2 border-primary border-b-4 text-on-primary font-title-md text-title-md tracking-wider uppercase flex items-center justify-center gap-2 active:translate-y-1 active:border-b-0 transition-all duration-150" data-next="" type="button">
<span>NEXT</span>
<span class="material-symbols-outlined text-on-primary">arrow_forward</span>
</button>
</footer>
</div>
</div>
