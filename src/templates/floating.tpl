<div class="rounded-[20px] bg-surface-container-lowest border-2 border-surface-container-highest border-b-4 shadow-2xl p-4 flex flex-col items-center gap-3 w-full h-full" data-float-root="">
<div class="relative flex items-center justify-center w-full pt-1">
<div class="absolute top-0 right-1 flex items-center gap-1 bg-tertiary-fixed text-on-tertiary-fixed px-2.5 py-1 rounded-full border-2 border-tertiary-fixed-dim shadow-sm">
<span class="material-symbols-outlined text-tertiary text-sm">timer</span>
<span class="font-label-md text-label-md font-extrabold">{{minutes}} min</span>
</div>
<div class="flex flex-col items-center">
<div class="w-16 h-16 rounded-full border-4 border-primary-container bg-surface-container overflow-hidden shadow-md z-10 animate-wobble" data-buddy-head="">
<img alt="Your buddy" class="w-full h-full object-cover" src="{{photo}}"/>
</div>
<div class="w-10 h-6 bg-primary-container rounded-t-xl rounded-b-lg -mt-2 border-2 border-primary flex items-center justify-center shadow-sm">
<div class="w-2.5 h-2.5 rounded-full bg-tertiary-fixed-dim border border-tertiary"></div>
</div>
</div>
</div>
<div class="w-full flex items-center justify-between bg-surface-container-low rounded-xl px-2 py-1.5 border border-surface-container-highest">
<button aria-label="Log water" class="quick-log-btn w-9 h-9 rounded-lg flex items-center justify-center text-lg hover:bg-surface-container-lowest active:scale-90 transition-transform" data-float-log="water" title="Log Water" type="button">
        💧
      </button>
<button aria-label="Log chai" class="quick-log-btn w-9 h-9 rounded-lg flex items-center justify-center text-lg hover:bg-surface-container-lowest active:scale-90 transition-transform" data-float-log="chai" title="Log Chai" type="button">
        ☕
      </button>
<button aria-label="Log snack" class="quick-log-btn w-9 h-9 rounded-lg flex items-center justify-center text-lg hover:bg-surface-container-lowest active:scale-90 transition-transform" data-float-log="snack" title="Log Chips" type="button">
        🍟
      </button>
<button aria-label="Log fruit" class="quick-log-btn w-9 h-9 rounded-lg flex items-center justify-center text-lg hover:bg-surface-container-lowest active:scale-90 transition-transform" data-float-log="fruit" title="Log Banana" type="button">
        🍌
      </button>
<button aria-label="Log meal" class="quick-log-btn w-9 h-9 rounded-lg flex items-center justify-center text-lg hover:bg-surface-container-lowest active:scale-90 transition-transform" data-float-log="meal" title="Log Meal" type="button">
        🍽️
      </button>
<button aria-label="Log walk" class="quick-log-btn w-9 h-9 rounded-lg flex items-center justify-center text-lg hover:bg-surface-container-lowest active:scale-90 transition-transform" data-float-log="walk" title="Log Walk" type="button">
        🚶
      </button>
</div>
<div class="relative w-full bg-surface-container-low border-2 border-surface-container-highest rounded-2xl px-3.5 py-2.5 text-center">
<p class="font-body-md text-body-md font-semibold text-on-surface" data-bubble-text="">{{bubble}}</p>
</div>
<div class="w-full grid grid-cols-2 gap-2.5 pt-0.5">
<button class="h-12 rounded-2xl bg-primary-container text-on-primary font-label-lg text-label-lg uppercase tracking-wider border-2 border-primary border-b-4 active:translate-y-1 active:border-b-2 transition-all duration-100 flex items-center justify-center" data-float-start="" type="button">
        START
      </button>
<button class="h-12 rounded-2xl bg-surface-container-lowest text-on-surface font-label-lg text-label-lg uppercase tracking-wider border-2 border-surface-container-highest border-b-4 active:translate-y-1 active:border-b-2 transition-all duration-100 flex items-center justify-center" data-float-later="" type="button">
        LATER
      </button>
</div>
</div>
