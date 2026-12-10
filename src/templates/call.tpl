<div class="stitch-root min-h-screen flex justify-center bg-on-primary-fixed text-on-primary">
<div class="relative w-full max-w-[412px] min-h-screen flex flex-col overflow-hidden bg-gradient-to-b from-primary-dim via-primary to-on-primary-fixed">

<!-- Ringing -->
<section class="flex-1 flex flex-col items-center px-6 pt-16 pb-10" data-view="ring">
<p class="font-label-lg text-label-lg uppercase tracking-widest text-primary-fixed">Incoming call</p>
<h1 class="font-headline-lg text-headline-lg mt-2">FitBuddy</h1>
<p class="font-body-md text-body-md text-primary-fixed-dim mt-1">Daily check-in</p>
<div class="relative mt-12 w-44 h-44 flex items-center justify-center">
<span class="absolute inset-0 rounded-full bg-primary-fixed/30 animate-ping"></span>
<span class="absolute -inset-4 rounded-full bg-primary-fixed/15 animate-ping [animation-delay:400ms]"></span>
<div class="relative w-40 h-40 rounded-full p-1.5 bg-gradient-to-tr from-primary-container to-tertiary-fixed-dim animate-wobble">
<img alt="Your buddy" class="w-full h-full rounded-full object-cover bg-surface-container-high" src="{{photo}}"/>
</div>
</div>
<p class="mt-10 font-title-lg text-title-lg text-center leading-snug">{{greeting}}</p>
<p class="mt-2 font-body-md text-body-md text-primary-fixed-dim text-center">{{sub}}</p>
<div class="mt-auto w-full flex items-start justify-around pt-10">
<div class="flex flex-col items-center gap-2">
<button aria-label="Decline" class="w-20 h-20 rounded-full bg-error text-on-error flex items-center justify-center border-b-4 border-error-dim active:translate-y-0.5 active:border-b-0 transition-all" data-decline="" type="button">
<span class="material-symbols-outlined text-[36px]" style="font-variation-settings: 'FILL' 1;">call_end</span>
</button>
<span class="font-label-lg text-label-lg">Decline</span>
</div>
<div class="flex flex-col items-center gap-2">
<button aria-label="Accept" class="w-20 h-20 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center border-b-4 border-secondary active:translate-y-0.5 active:border-b-0 transition-all animate-pulse" data-accept="" type="button">
<span class="material-symbols-outlined text-[36px]" style="font-variation-settings: 'FILL' 1;">call</span>
</button>
<span class="font-label-lg text-label-lg">Accept</span>
</div>
</div>
</section>

<!-- In call -->
<section class="hidden flex-1 flex-col items-center px-6 pt-12 pb-8" data-view="call">
<p class="font-label-lg text-label-lg uppercase tracking-widest text-primary-fixed" data-status="">Connecting…</p>
<h1 class="font-headline-md text-headline-md mt-1">FitBuddy</h1>
<p class="font-title-md text-title-md text-primary-fixed-dim tabular-nums" data-timer="">0:00</p>
<div class="relative mt-8 w-44 h-44 flex items-center justify-center">
<span class="absolute inset-0 rounded-full bg-primary-fixed/30 transition-transform duration-75" data-pulse=""></span>
<div class="relative w-36 h-36 rounded-full p-1.5 bg-gradient-to-tr from-primary-container to-tertiary-fixed-dim" data-avatar="">
<img alt="Your buddy" class="w-full h-full rounded-full object-cover bg-surface-container-high" src="{{photo}}"/>
</div>
</div>
<div class="mt-8 w-full flex-1 min-h-0 flex flex-col justify-end gap-3" aria-live="polite">
<div class="self-start max-w-[90%] bg-surface-container-lowest text-on-surface rounded-xl rounded-bl-sm border-2 border-outline-variant border-b-4 px-4 py-2.5 hidden" data-cap-buddy="">
<p class="font-body-md text-body-md" data-cap-buddy-text=""></p>
</div>
<div class="self-end max-w-[90%] bg-primary-container text-on-primary-container rounded-xl rounded-br-sm border-2 border-primary border-b-4 px-4 py-2.5 hidden" data-cap-user="">
<p class="font-body-md text-body-md" data-cap-user-text=""></p>
</div>
</div>
<div class="mt-6 w-full flex items-center justify-center gap-10">
<div class="flex flex-col items-center gap-2">
<button aria-label="Mute microphone" aria-pressed="false" class="w-16 h-16 rounded-full bg-primary-fixed/20 text-on-primary flex items-center justify-center border-2 border-primary-fixed/40 transition-all" data-mute="" type="button">
<span class="material-symbols-outlined text-[30px]" data-mute-icon="">mic</span>
</button>
<span class="font-label-md text-label-md" data-mute-label="">Mute</span>
</div>
<div class="flex flex-col items-center gap-2">
<button aria-label="Hang up" class="w-20 h-20 rounded-full bg-error text-on-error flex items-center justify-center border-b-4 border-error-dim active:translate-y-0.5 active:border-b-0 transition-all" data-hangup="" type="button">
<span class="material-symbols-outlined text-[36px]" style="font-variation-settings: 'FILL' 1;">call_end</span>
</button>
<span class="font-label-md text-label-md">Hang up</span>
</div>
</div>
</section>

<!-- Declined -->
<section class="hidden flex-1 flex-col items-center justify-center px-6 text-center gap-4" data-view="declined">
<div class="w-28 h-28 rounded-full p-1.5 bg-gradient-to-tr from-primary-container to-tertiary-fixed-dim">
<img alt="Your buddy" class="w-full h-full rounded-full object-cover bg-surface-container-high" src="{{photo}}"/>
</div>
<h2 class="font-headline-md text-headline-md">Buddy will remember this 👀</h2>
<p class="font-body-md text-body-md text-primary-fixed-dim">No stress, eda. I'll ask again later.</p>
<div class="w-full flex flex-col gap-3 mt-4">
<button class="w-full py-3.5 rounded-xl bg-secondary-container text-on-secondary-container font-label-lg text-label-lg border-b-4 border-secondary active:translate-y-0.5 active:border-b-0 transition-all" data-retry="" type="button">Okay, call me back</button>
<a class="w-full py-3.5 rounded-xl bg-primary-fixed/20 border-2 border-primary-fixed/40 font-label-lg text-label-lg" href="#/today">Back to today</a>
</div>
</section>

<!-- Summary -->
<section class="hidden flex-1 flex-col px-6 pt-12 pb-8" data-view="summary">
<div class="flex items-center gap-4">
<div class="w-16 h-16 rounded-full p-1 bg-gradient-to-tr from-primary-container to-tertiary-fixed-dim shrink-0">
<img alt="Your buddy" class="w-full h-full rounded-full object-cover bg-surface-container-high" src="{{photo}}"/>
</div>
<div>
<p class="font-label-md text-label-md uppercase tracking-wider text-primary-fixed">Call ended</p>
<h2 class="font-headline-md text-headline-md" data-sum-title="">Check-in done</h2>
</div>
</div>
<div class="mt-6 bg-surface-container-lowest text-on-surface rounded-xl border-2 border-outline-variant border-b-4 p-4 flex flex-col gap-2">
<h3 class="font-label-lg text-label-lg text-secondary uppercase tracking-wider">You promised</h3>
<ul class="flex flex-col gap-2" data-sum-promises=""></ul>
</div>
<div class="mt-4 bg-surface-container-lowest text-on-surface rounded-xl border-2 border-outline-variant border-b-4 p-4 flex flex-col gap-2">
<h3 class="font-label-lg text-label-lg text-secondary uppercase tracking-wider">Logged on the call</h3>
<ul class="flex flex-wrap gap-2" data-sum-logs=""></ul>
</div>
<p class="mt-4 font-label-lg text-label-lg text-primary-fixed hidden" data-sum-memory=""></p>
<div class="mt-auto pt-8 flex flex-col gap-3">
<a class="w-full py-4 rounded-xl bg-secondary-container text-on-secondary-container font-label-lg text-label-lg text-center border-b-4 border-secondary active:translate-y-0.5 active:border-b-0 transition-all" data-start="" href="#/setup?mode=desk">Start now</a>
<a class="w-full py-3.5 rounded-xl bg-primary-fixed/20 border-2 border-primary-fixed/40 font-label-lg text-label-lg text-center" href="#/today">Later</a>
</div>
</section>

</div>
</div>
