<!--each:rows--><!--if:done--><div class="flex items-center justify-between gap-2 p-3 lg:p-4 rounded-[16px] bg-surface-container-low border-2 border-surface-variant opacity-80">
<div class="flex min-w-0 items-center gap-3">
<div class="w-9 h-9 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center">
<span class="material-symbols-outlined text-xl">check_circle</span>
</div>
<span class="font-title-md text-title-md text-on-surface line-through">{{label}} x{{target}}</span>
</div>
<span class="shrink-0 font-label-md text-label-md text-primary">{{reps}} DONE</span>
</div><!--/if:done--><!--if:now--><div class="flex items-center justify-between gap-2 p-3 lg:p-4 rounded-[16px] bg-primary-fixed/40 border-2 border-primary-container border-b-4">
<div class="flex min-w-0 items-center gap-3">
<div class="w-9 h-9 rounded-full bg-primary-container text-on-primary flex items-center justify-center">
<span class="material-symbols-outlined text-xl" data-icon="play_arrow">play_arrow</span>
</div>
<span class="font-title-md text-title-md text-on-primary-fixed">{{label}} x{{target}}</span>
</div>
<span class="font-label-md text-label-md text-on-primary-container bg-primary-fixed px-2.5 py-1 rounded-full">{{reps}} / {{target}}</span>
</div><!--/if:now--><!--if:next--><div class="flex items-center justify-between gap-2 p-3 lg:p-4 rounded-[16px] bg-surface-container-lowest border-2 border-surface-variant">
<div class="flex min-w-0 items-center gap-3">
<div class="w-9 h-9 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center">
<span class="material-symbols-outlined text-xl" data-icon="{{icon}}">{{icon}}</span>
</div>
<span class="font-title-md text-title-md text-on-surface">{{label}} x{{target}}</span>
</div>
<span class="shrink-0 font-label-md text-label-md text-on-surface-variant">NEXT</span>
</div><!--/if:next--><!--/each:rows-->
