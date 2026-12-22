import { Directive, booleanAttribute, input } from '@angular/core';
import { BrnDrawer, BrnDrawerSwipeArea, BrnDrawerTrigger } from '@spartan-ng/brain/drawer-next';
import { BrnPopoverPortal, provideBrnPopoverFamily } from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[hlmDrawer],hlm-drawer',
	exportAs: 'hlmDrawer',
	hostDirectives: [
		{
			directive: BrnDrawer,
			inputs: [
				'initialFocus',
				'swipeDirection',
				'snapPoints',
				'snapPoint',
				'defaultSnapPoint',
				'snapToSequentialPoints',
			],
			outputs: ['snapPointChange', 'snapPointChangeDetails'],
		},
	],
})
export class HlmDrawer {
	public readonly showSwipeHandle = input<boolean, unknown>(false, { transform: booleanAttribute });
}

@Directive({
	selector: '[hlmDrawerTrigger]',
	exportAs: 'hlmDrawerTrigger',
	hostDirectives: [BrnDrawerTrigger],
	host: { 'data-slot': 'drawer-trigger' },
})
export class HlmDrawerTrigger {}

@Directive({
	selector: '[hlmDrawerSwipeArea]',
	exportAs: 'hlmDrawerSwipeArea',
	hostDirectives: [{ directive: BrnDrawerSwipeArea, inputs: ['id', 'disabled', 'swipeDirection'] }],
	host: { 'data-slot': 'drawer-swipe-area' },
})
export class HlmDrawerSwipeArea {}

@Directive({
	selector: '[hlmDrawerPortal]',
	exportAs: 'hlmDrawerPortal',
	providers: [provideBrnPopoverFamily('brnDrawer')],
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: hlmDrawerPortalContext',
				'brnPopoverPortalHandle: hlmDrawerPortalHandle',
				'brnPopoverPortalContainer: hlmDrawerPortalContainer',
			],
		},
	],
})
export class HlmDrawerPortal {}
