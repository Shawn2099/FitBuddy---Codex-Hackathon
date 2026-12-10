<div class="stitch-root bg-background text-on-background font-body min-h-screen flex flex-col items-center justify-between antialiased selection:bg-primary-container selection:text-on-primary-container">
<main class="w-full max-w-md min-h-screen flex flex-col justify-between px-5 pt-4 pb-8">
<header class="flex items-center justify-between">
<button aria-label="Back" class="w-11 h-11 rounded-xl bg-surface-container-lowest border-2 border-surface-variant border-b-4 border-b-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-back="" type="button">
<span class="material-symbols-outlined text-2xl" data-icon="arrow_back">arrow_back</span>
</button>
<span class="px-3 py-1 rounded-full bg-tertiary-container text-on-tertiary-container font-label font-bold text-xs tracking-wide">
        CAMERA HELP
      </span>
</header>
<section class="flex flex-col items-center text-center mt-4 mb-5">
<div class="relative flex items-center justify-center mb-5">
<div class="w-36 h-36 rounded-full bg-surface-container flex items-center justify-center border-2 border-surface-variant">
<div class="relative flex flex-col items-center mt-2">
<div class="animate-wobble w-20 h-20 rounded-full bg-secondary-container border-4 border-on-surface flex flex-col items-center justify-center shadow-sm z-10 relative">
<div class="flex items-center gap-3.5 mb-1">
<div class="w-2.5 h-2.5 rounded-full bg-on-surface"></div>
<div class="w-2.5 h-3 rounded-full bg-on-surface -translate-y-0.5"></div>
</div>
<div class="w-5 h-2.5 border-b-2 border-on-surface rounded-b-full"></div>
<div class="absolute -top-1 left-1/2 -translate-x-1/2 w-16 h-3 bg-primary rounded-full border-2 border-on-surface"></div>
</div>
<div class="w-14 h-9 bg-primary rounded-t-2xl rounded-b-xl border-2 border-on-surface -mt-2 flex items-center justify-center">
<div class="w-5 h-1.5 rounded-full bg-tertiary-container"></div>
</div>
</div>
</div>
<div class="absolute -bottom-1 -right-1 w-14 h-14 rounded-2xl bg-error-container text-on-error border-2 border-surface-container-lowest border-b-4 border-b-error flex items-center justify-center shadow-sm">
<span class="material-symbols-outlined text-3xl" data-icon="videocam_off" style="font-variation-settings: 'FILL' 1;">videocam_off</span>
</div>
</div>
<h1 class="font-headline font-extrabold text-3xl text-on-surface tracking-tight mb-2">{{title}}</h1>
<p class="font-body text-base text-on-surface-variant max-w-xs leading-relaxed">{{lead}}</p>
</section>
<section aria-label="How to enable camera" class="flex flex-col gap-3 mb-6">
<!--each:steps--><div class="bg-surface-container-lowest rounded-2xl border-2 border-surface-variant border-b-4 border-b-outline-variant p-4 flex items-center gap-4">
<div class="w-12 h-12 shrink-0 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center relative">
<span class="material-symbols-outlined text-2xl" data-icon="{{icon}}" style="font-variation-settings: 'FILL' 1;">{{icon}}</span>
<span class="absolute -top-1.5 -left-1.5 w-6 h-6 rounded-full bg-tertiary-container text-on-tertiary-container font-headline font-extrabold text-xs flex items-center justify-center border-2 border-surface-container-lowest">{{n}}</span>
</div>
<p class="font-headline font-bold text-base text-on-surface leading-snug">{{text}}</p>
</div><!--/each:steps-->
</section>
<footer class="flex flex-col items-center gap-3 mt-auto">
<button class="w-full h-14 rounded-2xl bg-primary text-on-primary font-headline font-extrabold text-lg tracking-wide border-b-4 border-primary-dim hover:bg-primary-dim active:translate-y-1 active:border-b-0 transition-all duration-150 flex items-center justify-center gap-2" data-retry="" type="button">
<span class="material-symbols-outlined text-2xl" data-icon="refresh">refresh</span>
<span>TRY AGAIN</span>
</button>
<button class="w-full h-12 rounded-2xl bg-surface-container-lowest text-on-surface font-headline font-extrabold text-base border-2 border-surface-variant border-b-4 border-b-outline-variant active:translate-y-0.5 active:border-b-2 transition-all duration-150 flex items-center justify-center gap-2" data-tour="" type="button">
<span class="material-symbols-outlined text-xl">tour</span>
<span>Show the tour again</span>
</button>
<div class="w-full mt-2 pt-4 border-t-2 border-surface-variant flex flex-col gap-3" data-demo-tools="">
<div class="flex items-center justify-between">
<span class="font-label font-bold text-xs tracking-wide text-on-surface-variant">DEMO TOOLS</span>
<span class="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label font-bold text-xs tracking-wide hidden" data-demo-chip="">Demo data</span>
</div>
<button class="w-full h-12 rounded-2xl bg-surface-container-lowest text-on-surface font-headline font-extrabold text-base border-2 border-surface-variant border-b-4 border-b-outline-variant active:translate-y-0.5 active:border-b-2 transition-all duration-150 flex items-center justify-center gap-2" data-demo-load="" type="button">
<span class="material-symbols-outlined text-xl">auto_awesome</span>
<span>Load demo data</span>
</button>
<button class="w-full h-12 rounded-2xl bg-error-container text-on-error-container font-headline font-extrabold text-base border-b-4 border-error active:translate-y-0.5 active:border-b-0 transition-all duration-150 flex items-center justify-center gap-2" data-demo-reset="" type="button">
<span class="material-symbols-outlined text-xl">delete_forever</span>
<span>Reset everything</span>
</button>
</div></footer>
</main>
</div>
