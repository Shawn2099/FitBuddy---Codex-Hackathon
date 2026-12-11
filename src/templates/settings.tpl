<div class="stitch-root bg-surface text-on-surface min-h-screen flex flex-col items-center">
<div class="w-full max-w-md min-h-screen flex flex-col bg-surface">
<header class="sticky top-0 z-30 bg-surface/95 backdrop-blur-sm px-4 py-3 flex items-center gap-3">
<button aria-label="Back" class="w-11 h-11 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 flex items-center justify-center text-on-surface hover:bg-surface-container active:translate-y-1 active:border-b-2 transition-all duration-150" data-back="" type="button">
<span class="material-symbols-outlined text-2xl">arrow_back</span>
</button>
<h1 class="font-headline font-extrabold text-2xl tracking-tight text-on-surface">Settings</h1>
</header>
<main class="flex-1 px-4 pt-2 pb-10 flex flex-col gap-5">
<section class="hidden flex flex-col gap-2" data-share-card="">
<h2 class="font-headline font-bold text-sm text-on-surface-variant px-2 tracking-wide">Open on a phone</h2>
<div class="bg-primary-container text-on-primary-container rounded-xl border-2 border-primary border-b-4 p-4 flex flex-col gap-2 text-center">
<span class="font-body text-sm">Open the public link, then type this passcode</span>
<span class="font-body font-bold text-sm break-all hidden" data-share-url=""></span>
<span class="font-headline font-extrabold text-5xl tracking-[0.25em] tabular-nums" data-share-pin=""></span>
<span class="font-label text-xs">Only shown on this laptop.</span>
</div>
</section>
<section class="flex flex-col gap-2" data-key-card="">
<h2 class="font-headline font-bold text-sm text-on-surface-variant px-2 tracking-wide">OpenAI API key</h2>
<div class="bg-surface-container-lowest rounded-xl border-2 border-outline-variant border-b-4 p-4 flex flex-col gap-3">
<div class="flex items-center gap-3.5">
<div class="w-11 h-11 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl">key</span>
</div>
<div class="flex flex-col min-w-0">
<span class="font-body font-bold text-base text-on-surface">Your key</span>
<span class="font-label text-xs text-on-surface-variant" data-key-status="">Not set</span>
</div>
</div>
<input aria-label="OpenAI API key" autocomplete="off" class="w-full rounded-xl border-2 border-outline-variant bg-surface px-3 py-2.5 font-body text-sm text-on-surface focus:border-primary outline-none" data-key-input="" placeholder="sk-..." spellcheck="false" type="password"/>
<div class="flex gap-2">
<button class="flex-1 px-4 py-2.5 rounded-xl bg-primary text-on-primary border-b-4 border-primary-dim font-label font-bold text-sm active:translate-y-0.5" data-key-save="" type="button">Save</button>
<button class="px-4 py-2.5 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 font-label font-bold text-sm text-on-surface active:translate-y-0.5" data-key-remove="" type="button">Remove</button>
</div>
<p class="font-label text-xs text-on-surface-variant">Your key stays in this browser and is sent only to FitBuddy's server for your AI requests. Get one at platform.openai.com.</p>
<p class="hidden font-label text-xs text-on-surface-variant" data-key-server="">This server already has a key, so yours is optional.</p>
</div>
</section>
<section class="flex flex-col gap-2">
<h2 class="font-headline font-bold text-sm text-on-surface-variant px-2 tracking-wide">Audio &amp; Coach</h2>
<div class="bg-surface-container-lowest rounded-xl border-2 border-outline-variant border-b-4 overflow-hidden divide-y-2 divide-surface-container">
<div class="p-4 flex items-center justify-between gap-3">
<div class="flex items-center gap-3.5">
<div class="w-11 h-11 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl">record_voice_over</span>
</div>
<span class="font-body font-bold text-base text-on-surface">Voice coach</span>
</div>
<button aria-checked="{{voice}}" class="toggle-btn w-14 h-8 rounded-full bg-primary border-2 border-primary-dim border-b-4 p-0.5 flex items-center justify-end transition-all duration-150 active:translate-y-0.5" data-off="toggle-btn w-14 h-8 rounded-full border-2 border-b-4 p-0.5 flex items-center transition-all duration-150 active:translate-y-0.5 bg-surface-container-highest border-outline-variant justify-start" data-on="toggle-btn w-14 h-8 rounded-full bg-primary border-2 border-primary-dim border-b-4 p-0.5 flex items-center justify-end transition-all duration-150 active:translate-y-0.5" data-sel="{{voice}}" data-toggle="voice" role="switch" type="button">
<span class="w-6 h-6 rounded-full bg-surface-container-lowest shadow-sm transition-transform duration-150"></span>
</button>
</div>
<div class="p-4 flex flex-col gap-3">
<div class="flex items-center gap-3.5">
<div class="w-11 h-11 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl">translate</span>
</div>
<span class="font-body font-bold text-base text-on-surface">Coach language</span>
</div>
<div class="grid grid-cols-3 gap-1.5 bg-surface-container p-1.5 rounded-xl border-2 border-surface-container-highest">
<button class="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-lang="english" data-off="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-on="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs bg-primary text-on-primary border-b-4 border-primary-dim shadow-sm transition-all duration-150" data-sel="{{english}}" type="button">English</button>
<button class="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs bg-primary text-on-primary border-b-4 border-primary-dim shadow-sm transition-all duration-150" data-lang="manglish" data-off="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-on="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs bg-primary text-on-primary border-b-4 border-primary-dim shadow-sm transition-all duration-150" data-sel="{{manglish}}" type="button">Manglish</button>
<button class="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-lang="malayalam" data-off="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-on="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs bg-primary text-on-primary border-b-4 border-primary-dim shadow-sm transition-all duration-150" data-sel="{{malayalam}}" type="button">Malayalam</button>
</div>
</div>
<div class="p-4 flex flex-col gap-3" data-tone-block>
<div class="flex items-center gap-3.5">
<div class="w-11 h-11 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl">sentiment_satisfied</span>
</div>
<span class="font-body font-bold text-base text-on-surface">Buddy's personality</span>
</div>
<div class="grid grid-cols-3 gap-1.5 bg-surface-container p-1.5 rounded-xl border-2 border-surface-container-highest">
<button class="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-tone="chill" data-off="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-on="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs bg-primary text-on-primary border-b-4 border-primary-dim shadow-sm transition-all duration-150" data-sel="{{chill}}" type="button">Chill</button>
<button class="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-tone="strict" data-off="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-on="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs bg-primary text-on-primary border-b-4 border-primary-dim shadow-sm transition-all duration-150" data-sel="{{strict}}" type="button">Strict coach</button>
<button class="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-tone="manglish" data-off="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-on="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs bg-primary text-on-primary border-b-4 border-primary-dim shadow-sm transition-all duration-150" data-sel="{{toneManglish}}" type="button">Full Manglish</button>
</div>
</div>
<div class="p-4 flex flex-col gap-3" data-voice-block>
<div class="flex items-center gap-3.5">
<div class="w-11 h-11 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl">graphic_eq</span>
</div>
<span class="font-body font-bold text-base text-on-surface">Buddy's voice</span>
</div>
<div class="flex flex-col gap-1.5" data-voice-list></div>
</div>
<div class="p-4 flex items-center justify-between gap-3">
<div class="flex items-center gap-3.5">
<div class="w-11 h-11 rounded-xl bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl">music_note</span>
</div>
<span class="font-body font-bold text-base text-on-surface">Sounds (chenda beat)</span>
</div>
<button aria-checked="{{sound}}" class="toggle-btn w-14 h-8 rounded-full bg-primary border-2 border-primary-dim border-b-4 p-0.5 flex items-center justify-end transition-all duration-150 active:translate-y-0.5" data-off="toggle-btn w-14 h-8 rounded-full border-2 border-b-4 p-0.5 flex items-center transition-all duration-150 active:translate-y-0.5 bg-surface-container-highest border-outline-variant justify-start" data-on="toggle-btn w-14 h-8 rounded-full bg-primary border-2 border-primary-dim border-b-4 p-0.5 flex items-center justify-end transition-all duration-150 active:translate-y-0.5" data-sel="{{sound}}" data-toggle="sound" role="switch" type="button">
<span class="w-6 h-6 rounded-full bg-surface-container-lowest shadow-sm transition-transform duration-150"></span>
</button>
</div>
<div class="p-4 flex items-center justify-between gap-3">
<div class="flex items-center gap-3.5">
<div class="w-11 h-11 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl">vibration</span>
</div>
<span class="font-body font-bold text-base text-on-surface">Vibration</span>
</div>
<button aria-checked="{{vibration}}" class="toggle-btn w-14 h-8 rounded-full bg-primary border-2 border-primary-dim border-b-4 p-0.5 flex items-center justify-end transition-all duration-150 active:translate-y-0.5" data-off="toggle-btn w-14 h-8 rounded-full border-2 border-b-4 p-0.5 flex items-center transition-all duration-150 active:translate-y-0.5 bg-surface-container-highest border-outline-variant justify-start" data-on="toggle-btn w-14 h-8 rounded-full bg-primary border-2 border-primary-dim border-b-4 p-0.5 flex items-center justify-end transition-all duration-150 active:translate-y-0.5" data-sel="{{vibration}}" data-toggle="vibration" role="switch" type="button">
<span class="w-6 h-6 rounded-full bg-surface-container-lowest shadow-sm transition-transform duration-150"></span>
</button>
</div>
</div>
</section>
<section class="flex flex-col gap-2">
<h2 class="font-headline font-bold text-sm text-on-surface-variant px-2 tracking-wide">Connections</h2>
<div class="bg-surface-container-lowest rounded-xl border-2 border-outline-variant border-b-4 overflow-hidden" data-health-row=""></div>
</section>
<section class="flex flex-col gap-2">
<h2 class="font-headline font-bold text-sm text-on-surface-variant px-2 tracking-wide">Habits &amp; Goals</h2>
<div class="bg-surface-container-lowest rounded-xl border-2 border-outline-variant border-b-4 overflow-hidden divide-y-2 divide-surface-container">
<div class="p-4 flex items-center justify-between gap-3">
<div class="flex items-center gap-3.5">
<div class="w-11 h-11 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl">notifications_active</span>
</div>
<div class="flex flex-col">
<span class="font-body font-bold text-base text-on-surface">Move nudges</span>
<span class="font-body font-medium text-xs text-on-surface-variant">After 50 min sitting: 1-min desk snack?</span>
</div>
</div>
<button aria-checked="{{nudges}}" class="toggle-btn shrink-0 w-14 h-8 rounded-full bg-primary border-2 border-primary-dim border-b-4 p-0.5 flex items-center justify-end transition-all duration-150 active:translate-y-0.5" data-off="toggle-btn shrink-0 w-14 h-8 rounded-full border-2 border-b-4 p-0.5 flex items-center transition-all duration-150 active:translate-y-0.5 bg-surface-container-highest border-outline-variant justify-start" data-on="toggle-btn shrink-0 w-14 h-8 rounded-full bg-primary border-2 border-primary-dim border-b-4 p-0.5 flex items-center justify-end transition-all duration-150 active:translate-y-0.5" data-sel="{{nudges}}" data-toggle="nudges" role="switch" type="button">
<span class="w-6 h-6 rounded-full bg-surface-container-lowest shadow-sm transition-transform duration-150"></span>
</button>
</div><div class="p-4 flex items-center justify-between gap-3">
<div class="flex items-center gap-3.5">
<div class="w-11 h-11 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl">pets</span>
</div>
<div class="flex flex-col">
<span class="font-body font-bold text-base text-on-surface">Always-on buddy</span>
<span class="font-body font-medium text-xs text-on-surface-variant">Comes back within 15 s if you swipe it away</span>
</div>
</div>
<button aria-checked="{{buddyNotify}}" class="toggle-btn shrink-0 w-14 h-8 rounded-full bg-primary border-2 border-primary-dim border-b-4 p-0.5 flex items-center justify-end transition-all duration-150 active:translate-y-0.5" data-off="toggle-btn shrink-0 w-14 h-8 rounded-full border-2 border-b-4 p-0.5 flex items-center transition-all duration-150 active:translate-y-0.5 bg-surface-container-highest border-outline-variant justify-start" data-on="toggle-btn shrink-0 w-14 h-8 rounded-full bg-primary border-2 border-primary-dim border-b-4 p-0.5 flex items-center justify-end transition-all duration-150 active:translate-y-0.5" data-sel="{{buddyNotify}}" data-toggle="buddyNotify" role="switch" type="button">
<span class="w-6 h-6 rounded-full bg-surface-container-lowest shadow-sm transition-transform duration-150"></span>
</button>
</div><div class="p-4 flex flex-col gap-3" data-push-extra="">
<div class="flex items-center gap-3.5">
<div class="w-11 h-11 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl">directions_walk</span>
</div>
<div class="flex flex-col">
<span class="font-body font-bold text-base text-on-surface">Push me to move</span>
<span class="font-body font-medium text-xs text-on-surface-variant">How soon after you sit down</span>
</div>
</div>
<div class="grid grid-cols-3 gap-1.5 bg-surface-container p-1.5 rounded-xl border-2 border-surface-container-highest">
<button class="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-push-intensity="gentle" data-off="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-on="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs bg-primary text-on-primary border-b-4 border-primary-dim shadow-sm transition-all duration-150" data-sel="{{gentle}}" type="button">Gentle · 60 min</button>
<button class="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-push-intensity="normal" data-off="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-on="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs bg-primary text-on-primary border-b-4 border-primary-dim shadow-sm transition-all duration-150" data-sel="{{normal}}" type="button">Normal · 45 min</button>
<button class="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-push-intensity="coach" data-off="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs text-on-surface-variant hover:text-on-surface transition-all duration-150" data-on="lang-opt py-2 px-2 rounded-lg font-label font-bold text-xs bg-primary text-on-primary border-b-4 border-primary-dim shadow-sm transition-all duration-150" data-sel="{{coach}}" type="button">Coach mode · 30 min</button>
</div>
<div class="flex items-center gap-2 flex-wrap">
<span class="font-body font-bold text-sm text-on-surface">Quiet hours</span>
<input aria-label="Quiet hours start" class="font-body font-bold text-sm text-on-surface bg-surface-container-low border-2 border-outline-variant rounded-xl px-2 py-1.5" data-quiet-start="" type="time" value="{{quietStart}}"/>
<span class="font-body text-sm text-on-surface-variant">to</span>
<input aria-label="Quiet hours end" class="font-body font-bold text-sm text-on-surface bg-surface-container-low border-2 border-outline-variant rounded-xl px-2 py-1.5" data-quiet-end="" type="time" value="{{quietEnd}}"/>
</div>
<p class="font-body font-medium text-xs text-on-surface-variant">No buzzing in quiet hours. The buddy stays in the shade, silently.</p>
</div>
<div class="hidden px-4 pb-4" data-install-hint="">
<div class="rounded-xl bg-tertiary-container text-on-tertiary-container p-3 flex flex-col gap-2">
<p class="font-body font-bold text-sm">Install FitBuddy on your home screen</p>
<p class="font-body font-medium text-xs" data-install-text=""></p>
<button class="hidden self-start px-4 py-2 rounded-xl bg-primary text-on-primary border-b-4 border-primary-dim font-label font-bold text-sm active:translate-y-0.5" data-install-btn="" type="button">Install FitBuddy</button>
</div>
</div>
<div class="p-4 flex items-center justify-between gap-3">
<div class="flex items-center gap-3.5">
<div class="w-11 h-11 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl">call</span>
</div>
<div class="flex flex-col">
<span class="font-body font-bold text-base text-on-surface">Buddy call</span>
<span class="font-body font-medium text-xs text-on-surface-variant">Buddy rings you for a check-in</span>
</div>
</div>
<button aria-checked="{{buddyCall}}" class="toggle-btn shrink-0 w-14 h-8 rounded-full bg-primary border-2 border-primary-dim border-b-4 p-0.5 flex items-center justify-end transition-all duration-150 active:translate-y-0.5" data-off="toggle-btn shrink-0 w-14 h-8 rounded-full border-2 border-b-4 p-0.5 flex items-center transition-all duration-150 active:translate-y-0.5 bg-surface-container-highest border-outline-variant justify-start" data-on="toggle-btn shrink-0 w-14 h-8 rounded-full bg-primary border-2 border-primary-dim border-b-4 p-0.5 flex items-center justify-end transition-all duration-150 active:translate-y-0.5" data-sel="{{buddyCall}}" data-toggle="buddyCall" role="switch" type="button">
<span class="w-6 h-6 rounded-full bg-surface-container-lowest shadow-sm transition-transform duration-150"></span>
</button>
</div><div class="px-4 pb-4 flex items-center gap-3" data-call-extra=""><input aria-label="Call time" class="font-body font-bold text-base text-on-surface bg-surface-container-low border-2 border-outline-variant rounded-xl px-3 py-2" data-call-time="" type="time" value="{{callTime}}"/><button class="font-body font-bold text-sm text-primary underline" data-call-test="" type="button">Ring me in 5 seconds</button></div>
<button class="w-full p-4 flex items-center justify-between gap-3 hover:bg-surface-container-low active:bg-surface-container transition-colors text-left" data-goal="" type="button">
<div class="flex items-center gap-3.5">
<div class="w-11 h-11 rounded-xl bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl">timer</span>
</div>
<span class="font-body font-bold text-base text-on-surface">Daily goal</span>
</div>
<div class="flex items-center gap-1.5">
<span class="px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label font-bold text-sm" data-goal-pill="">{{goal}} min</span>
<span class="material-symbols-outlined text-on-surface-variant">chevron_right</span>
</div>
</button>
</div>
</section>
<section class="bg-surface-container-lowest rounded-xl border-2 border-outline-variant border-b-4 p-4 flex items-center gap-3.5">
<div class="w-11 h-11 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-2xl">lock</span>
</div>
<p class="font-body font-semibold text-sm text-on-surface leading-snug">Video and selfies stay on your phone</p>
</section>
<div class="pt-2 pb-4 flex justify-center">
<button class="px-6 py-3 rounded-xl font-label font-bold text-sm text-error hover:bg-on-error active:translate-y-0.5 transition-all duration-150" data-reset="" type="button">
          Reset buddy
        </button>
</div>
</main>
</div>
</div>
