import { Directive } from '@angular/core';
import {
	BrnToastAction,
	BrnToastClose,
	BrnToastContent,
	BrnToastDescription,
	BrnToastRoot,
	BrnToastTitle,
	BrnToastViewport,
} from '@spartan-ng/brain/toast-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmToastViewport],hlm-toast-viewport',
	hostDirectives: [BrnToastViewport],
	host: { 'data-slot': 'toast-viewport' },
})
export class HlmToastViewport {
	constructor() {
		classes(() => 'fixed right-6 bottom-6 z-50 flex w-[calc(100%-3rem)] outline-none sm:w-[356px]');
	}
}

@Directive({
	selector: '[hlmToastRoot],hlm-toast-root',
	hostDirectives: [{ directive: BrnToastRoot, inputs: ['toast', 'swipeDirection'] }],
	host: { 'data-slot': 'toast' },
})
export class HlmToastRoot {
	constructor() {
		classes(() => [
			"spartan-toast bg-popover absolute bottom-0 [transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))] border [--gap:0.75rem] [--height:var(--toast-frontmost-height,var(--toast-height))] [--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))] [--peek:0.75rem] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))] [transition:transform_500ms_cubic-bezier(0.22,1,0.36,1),opacity_500ms,height_150ms] after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-[''] [&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(150%)]",
			'spartan-toast data-expanded:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))] data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))] data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))] data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))] data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]',
			'spartan-toast data-expanded:data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))] data-expanded:data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))] data-expanded:data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))] data-expanded:data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]',
			'spartan-toast focus-visible:border-ring focus-visible:ring-ring/50 group/toast text-popover-foreground pointer-events-auto right-0 z-[calc(1000-var(--toast-index))] h-(--height) w-full origin-bottom rounded-2xl shadow-lg will-change-transform outline-none select-none focus-visible:ring-[3px] data-expanded:h-(--toast-height) data-limited:opacity-0 data-starting-style:[transform:translateY(150%)]',
		]);
	}
}

@Directive({
	selector: '[hlmToastContent],hlm-toast-content',
	hostDirectives: [BrnToastContent],
	host: { 'data-slot': 'toast-content' },
})
export class HlmToastContent {
	constructor() {
		classes(
			() =>
				'flex flex-col gap-1.5 overflow-hidden p-4 pe-10 text-[13px] transition-opacity duration-250 data-behind:opacity-0 data-expanded:opacity-100',
		);
	}
}

@Directive({
	selector: '[hlmToastTitle],hlm-toast-title',
	hostDirectives: [BrnToastTitle],
	host: { 'data-slot': 'toast-title' },
})
export class HlmToastTitle {
	constructor() {
		classes(() => 'leading-normal font-medium');
	}
}

@Directive({
	selector: '[hlmToastDescription],hlm-toast-description',
	hostDirectives: [BrnToastDescription],
	host: { 'data-slot': 'toast-description' },
})
export class HlmToastDescription {
	constructor() {
		classes(() => 'text-muted-foreground leading-normal');
	}
}

@Directive({
	selector: 'button[hlmToastAction]',
	hostDirectives: [BrnToastAction],
	host: { 'data-slot': 'toast-action' },
})
export class HlmToastAction {
	constructor() {
		classes(
			() =>
				'bg-primary text-primary-foreground focus-visible:ring-ring/50 inline-flex h-6 w-fit shrink-0 items-center rounded-sm px-2 text-xs font-medium outline-none focus-visible:ring-[3px]',
		);
	}
}

@Directive({
	selector: 'button[hlmToastClose]',
	hostDirectives: [BrnToastClose],
	host: { 'data-slot': 'toast-close' },
})
export class HlmToastClose {
	constructor() {
		classes(
			() =>
				'text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute end-2 top-2 inline-flex size-6 items-center justify-center rounded-md outline-none focus-visible:ring-[3px]',
		);
	}
}
