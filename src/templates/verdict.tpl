<section aria-label="Buddy's verdict" class="bg-surface-container-lowest rounded-xl border-2 border-primary-container border-b-4 p-4 flex flex-col gap-3" data-verdict="">
<div class="flex items-center gap-3">
<div class="w-16 h-16 rounded-full bg-primary-container border-4 border-primary-fixed flex items-center justify-center text-on-primary shrink-0">
<span class="font-headline-sm text-headline-sm" data-v-score="">{{score}}</span>
</div>
<div class="min-w-0">
<div class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Buddy's verdict</div>
<div class="font-title-md text-title-md text-on-surface" data-v-headline="">{{headline}}</div>
</div>
</div>
<p class="font-body-md text-body-md text-on-surface" data-v-roast="">{{roast}}</p>
<p class="hidden font-body-md text-body-md text-on-tertiary-fixed bg-tertiary-fixed rounded-lg px-3 py-2 flex items-start gap-2" data-v-task=""></p>
<p class="hidden font-body-md text-body-md text-error" data-v-error="" role="alert"></p>
<div class="hidden rounded-lg overflow-hidden border-2 border-surface-variant" data-v-card=""><img alt="Your proof card" class="w-full block" data-v-img=""/></div>
<div class="grid grid-cols-2 gap-3">
<button class="h-12 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 font-label-lg text-label-lg text-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150 disabled:opacity-50" data-v-refresh="" type="button"><span class="material-symbols-outlined text-[20px]">refresh</span>Refresh</button>
<button class="h-12 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg border-b-4 border-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-0 transition-all duration-150 disabled:opacity-50" data-v-send="" type="button"><span class="material-symbols-outlined text-[20px]" style="font-variation-settings: 'FILL' 1;">send</span><span data-v-send-label="">Send proof</span></button>
</div>
</section>
