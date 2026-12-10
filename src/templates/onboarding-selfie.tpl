<div class="stitch-root bg-surface text-on-surface font-body antialiased selection:bg-primary-container selection:text-on-primary-container">
<main class="max-w-[412px] mx-auto min-h-screen flex flex-col justify-between px-5 py-6">
<header class="w-full pt-1">
<div class="flex items-center gap-3">
<div class="flex-1 h-4 bg-surface-container-highest rounded-full overflow-hidden border-2 border-outline-variant/40 p-0.5">
<div class="h-full bg-primary rounded-full transition-all duration-500 w-1/3"></div>
</div>
<span class="bg-tertiary-container text-on-tertiary-container font-headline font-extrabold text-sm px-3 py-1 rounded-full border-b-2 border-tertiary-fixed-dim">1/3</span>
</div>
</header>
<section class="text-center mt-5 mb-4">
<h1 class="font-headline font-extrabold text-3xl text-on-surface tracking-tight leading-tight">
        Snap your buddy face!
      </h1>
<p class="font-body text-base text-on-surface-variant mt-2 font-medium">
        Make your wobble-head workout pal.
      </p>
</section>
<section class="flex items-center justify-center gap-3 my-auto py-2">
<div class="relative flex-shrink-0">
<div class="w-44 h-44 rounded-full bg-surface-container-lowest border-4 border-primary shadow-sm flex items-center justify-center relative overflow-hidden overflow-hidden">
<div class="absolute inset-0 bg-primary-container/15"></div><video class="absolute inset-0 h-full w-full scale-x-[-1] object-cover" data-video="" muted="" playsinline=""></video>
<div class="w-24 h-32 rounded-full border-4 border-dashed border-primary/70 flex flex-col items-center justify-center relative z-10 relative z-10" data-cam-guide="">
<div class="flex gap-4 mb-2">
<span class="w-2 h-2 rounded-full bg-primary/50"></span>
<span class="w-2 h-2 rounded-full bg-primary/50"></span>
</div>
<div class="w-6 h-3 border-b-2 border-primary/50 rounded-b-full"></div>
</div>
<span class="material-symbols-outlined text-primary/40 text-xl absolute bottom-3" data-cam-guide="" style="font-variation-settings: 'FILL' 1;">face</span>
</div>
<div class="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-secondary-container text-on-secondary-container text-xs font-extrabold px-3 py-0.5 rounded-full border-2 border-surface shadow-sm whitespace-nowrap" data-cam-msg="">
          Align face
        </div>
</div>
<div class="flex-1 bg-surface-container-lowest rounded-2xl border-2 border-outline-variant/40 border-b-4 border-b-outline-variant p-3 flex flex-col items-center justify-center text-center">
<span class="text-xs font-extrabold text-primary uppercase tracking-wide mb-2">Preview</span>
<div class="relative flex flex-col items-center my-1" data-preview="">
<div class="w-16 h-16 rounded-full border-4 border-tertiary-container overflow-hidden bg-surface-container shadow-sm z-10 animate-wobble" data-buddy-head="">
<img alt="Buddy preview" class="w-full h-full object-cover" src="{{photo}}"/>
</div>
<div class="-mt-2 flex flex-col items-center">
<div class="w-10 h-9 bg-primary rounded-t-xl rounded-b-lg border-b-4 border-primary-dim flex items-center justify-center relative">
<div class="w-6 h-1.5 bg-tertiary-container rounded-full"></div>
</div>
<div class="flex gap-2 -mt-0.5">
<div class="w-2.5 h-3 bg-on-surface rounded-b-full"></div>
<div class="w-2.5 h-3 bg-on-surface rounded-b-full"></div>
</div>
</div>
</div>
<p class="text-xs font-bold text-on-surface-variant mt-2 leading-tight">
          Wobble Buddy
        </p>
</div>
</section>
<div class="flex justify-center my-4">
<div class="inline-flex items-center gap-2 bg-surface-container-low border-2 border-outline-variant/40 rounded-full px-4 py-2">
<span class="material-symbols-outlined text-primary text-lg" style="font-variation-settings: 'FILL' 1;">lock</span>
<span class="font-label text-xs font-bold text-on-surface-variant">
          Your photo stays on your phone
        </span>
</div>
</div>
<footer class="w-full flex flex-col gap-3 pt-2">
<button class="w-full h-14 bg-primary text-on-primary rounded-2xl border-b-4 border-primary-dim font-headline font-extrabold text-base tracking-wide flex items-center justify-center gap-2.5 active:translate-y-1 active:border-b-0 transition-all duration-100" data-snap="" type="button">
<span class="material-symbols-outlined text-2xl" style="font-variation-settings: 'FILL' 1;">photo_camera</span>
<span>{{snapLabel}}</span>
</button>
<button class="w-full py-2.5 text-on-surface-variant font-headline font-bold text-sm hover:text-on-surface transition-colors" data-next="" type="button">{{nextLabel}}</button>
</footer>
</main>
</div>
