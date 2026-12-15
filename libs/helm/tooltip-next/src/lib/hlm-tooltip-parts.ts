import { Directive } from '@angular/core';
import { BrnPopoverPortal, provideBrnPopoverPositionerClass } from '@spartan-ng/brain/popover-next';
import { BrnTooltipArrow, BrnTooltipPopup, BrnTooltipTrigger } from '@spartan-ng/brain/tooltip-next';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmTooltipTriggerConfigLayer } from './hlm-tooltip.token';

@Directive({
	selector: '[hlmTooltipTrigger]',
	exportAs: 'hlmTooltipTrigger',
	providers: [provideHlmTooltipTriggerConfigLayer()],
	hostDirectives: [
		{
			directive: BrnTooltipTrigger,
			inputs: [
				'id',
				'disabled',
				'delay',
				'closeDelay',
				'closeOnClick',
				'showOnOverflow',
				'useTextContent',
				'handle',
				'payload',
			],
		},
	],
	host: { 'data-slot': 'tooltip-trigger' },
})
export class HlmTooltipTrigger {}

@Directive({
	selector: '[hlmTooltipPortal]',
	exportAs: 'hlmTooltipPortal',
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: hlmTooltipPortalContext',
				'brnPopoverPortalHandle: hlmTooltipPortalHandle',
				'brnPopoverPortalContainer: hlmTooltipPortalContainer',
			],
		},
	],
})
export class HlmTooltipPortal {}

@Directive({
	selector: '[hlmTooltipContent],hlm-tooltip-content',
	exportAs: 'hlmTooltipContent',
	providers: [
		provideBrnPopoverPositionerClass(
			'z-50 data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		),
	],
	hostDirectives: [{ directive: BrnTooltipPopup, inputs: ['id', 'positionerClass'] }],
	host: { 'data-slot': 'tooltip-content' },
})
export class HlmTooltipContent {
	constructor() {
		classes(() => [
			'spartan-tooltip-content spartan-tooltip-content-logical bg-foreground text-background z-50 w-fit max-w-xs origin-(--transform-origin)',
			'spartan-tooltip-content inline-flex items-center gap-1.5 has-data-[slot=kbd]:pr-1.5 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-sm',
		]);
	}
}

@Directive({
	selector: '[hlmTooltipArrow],hlm-tooltip-arrow',
	exportAs: 'hlmTooltipArrow',
	hostDirectives: [BrnTooltipArrow],
	host: { 'data-slot': 'tooltip-arrow' },
})
export class HlmTooltipArrow {
	constructor() {
		classes(() => [
			'spartan-tooltip-arrow spartan-tooltip-arrow-logical bg-foreground fill-foreground z-50 data-[side=bottom]:top-1 data-[side=left]:top-1/2! data-[side=left]:-right-1 data-[side=left]:-translate-y-1/2 data-[side=right]:top-1/2! data-[side=right]:-left-1 data-[side=right]:-translate-y-1/2 data-[side=top]:-bottom-2.5',
			'spartan-tooltip-arrow block',
		]);
	}
}
