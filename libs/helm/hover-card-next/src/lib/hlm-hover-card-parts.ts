import { Directive } from '@angular/core';
import { BrnHoverCardPopup, BrnHoverCardTrigger } from '@spartan-ng/brain/hover-card-next';
import { BrnPopoverPortal, provideBrnPopoverPositionerClass } from '@spartan-ng/brain/popover-next';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmHoverCardTriggerConfigLayer } from './hlm-hover-card.token';

@Directive({
	selector: '[hlmHoverCardTrigger]',
	exportAs: 'hlmHoverCardTrigger',
	providers: [provideHlmHoverCardTriggerConfigLayer()],
	hostDirectives: [
		{ directive: BrnHoverCardTrigger, inputs: ['id', 'disabled', 'delay', 'closeDelay', 'handle', 'payload'] },
	],
	host: { 'data-slot': 'hover-card-trigger' },
})
export class HlmHoverCardTrigger {}

@Directive({
	selector: '[hlmHoverCardPortal]',
	exportAs: 'hlmHoverCardPortal',
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: hlmHoverCardPortalContext',
				'brnPopoverPortalHandle: hlmHoverCardPortalHandle',
				'brnPopoverPortalContainer: hlmHoverCardPortalContainer',
			],
		},
	],
})
export class HlmHoverCardPortal {}

@Directive({
	selector: '[hlmHoverCardContent],hlm-hover-card-content',
	exportAs: 'hlmHoverCardContent',
	providers: [
		provideBrnPopoverPositionerClass(
			'z-50 data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		),
	],
	hostDirectives: [{ directive: BrnHoverCardPopup, inputs: ['id', 'positionerClass'] }],
	host: { 'data-slot': 'hover-card-content' },
})
export class HlmHoverCardContent {
	constructor() {
		classes(() => [
			'spartan-hover-card-content spartan-hover-card-content-logical z-50 origin-(--transform-origin) outline-hidden',
			'spartan-hover-card-content block',
		]);
	}
}
