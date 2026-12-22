import { Directive, booleanAttribute, input } from '@angular/core';
import {
	BrnMenuGroup,
	BrnMenuGroupLabel,
	BrnMenuItemShortcut,
	BrnMenuPopup,
	BrnMenuSeparator,
	provideBrnMenuPortalOwner,
} from '@spartan-ng/brain/menu-next';
import { BrnMenubarTrigger } from '@spartan-ng/brain/menubar-next';
import { BrnPopoverPortal, provideBrnPopoverPositionerClass } from '@spartan-ng/brain/popover-next';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmMenubarTriggerConfigLayer } from './hlm-menubar.token';

@Directive({
	selector: '[hlmMenubarTrigger]',
	exportAs: 'hlmMenubarTrigger',
	providers: [provideHlmMenubarTriggerConfigLayer()],
	hostDirectives: [{ directive: BrnMenubarTrigger, inputs: ['id', 'disabled', 'cooldown'] }],
	host: { 'data-slot': 'menubar-trigger' },
})
export class HlmMenubarTrigger {
	constructor() {
		classes(
			() =>
				'spartan-menubar-trigger focus-visible:bg-muted flex items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50',
		);
	}
}

@Directive({
	selector: '[hlmMenubarPortal]',
	exportAs: 'hlmMenubarPortal',
	providers: [provideBrnMenuPortalOwner()],
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: hlmMenubarPortalContext',
				'brnPopoverPortalContainer: hlmMenubarPortalContainer',
			],
		},
	],
})
export class HlmMenubarPortal {}

@Directive({
	selector: '[hlmMenubarContent],hlm-menubar-content',
	exportAs: 'hlmMenubarContent',
	providers: [
		provideBrnPopoverPositionerClass(
			'z-50 data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		),
	],
	hostDirectives: [{ directive: BrnMenuPopup, inputs: ['id', 'initialFocus', 'positionerClass'] }],
	host: { 'data-slot': 'menubar-content' },
})
export class HlmMenubarContent {
	constructor() {
		classes(() => [
			'spartan-menubar-content z-50 block max-h-(--available-height) origin-(--transform-origin) overflow-x-hidden overflow-y-auto outline-none data-closed:overflow-hidden',
			'spartan-menubar-content-logical',
		]);
	}
}

@Directive({
	selector: '[hlmMenubarSubContent],hlm-menubar-sub-content',
	exportAs: 'hlmMenubarSubContent',
	providers: [
		provideBrnPopoverPositionerClass(
			'z-50 data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		),
	],
	hostDirectives: [{ directive: BrnMenuPopup, inputs: ['id', 'initialFocus', 'positionerClass'] }],
	host: { 'data-slot': 'menubar-sub-content' },
})
export class HlmMenubarSubContent {
	constructor() {
		classes(() => [
			'spartan-menubar-sub-content z-50 block w-auto origin-(--transform-origin) overflow-x-hidden overflow-y-auto outline-none',
			'spartan-menubar-content-logical',
		]);
	}
}

@Directive({
	selector: '[hlmMenubarGroup],hlm-menubar-group',
	exportAs: 'hlmMenubarGroup',
	hostDirectives: [{ directive: BrnMenuGroup, inputs: ['hidden'] }],
	host: { 'data-slot': 'menubar-group' },
})
export class HlmMenubarGroup {
	constructor() {
		classes(() => 'block');
	}
}

@Directive({
	selector: '[hlmMenubarLabel],hlm-menubar-label',
	exportAs: 'hlmMenubarLabel',
	hostDirectives: [{ directive: BrnMenuGroupLabel, inputs: ['id', 'aria-hidden'] }],
	host: {
		'data-slot': 'menubar-label',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmMenubarLabel {
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(() => 'spartan-menubar-label block');
	}
}

@Directive({
	selector: '[hlmMenubarSeparator],hlm-menubar-separator',
	exportAs: 'hlmMenubarSeparator',
	hostDirectives: [{ directive: BrnMenuSeparator, inputs: ['orientation'] }],
	host: { 'data-slot': 'menubar-separator' },
})
export class HlmMenubarSeparator {
	constructor() {
		classes(() => 'spartan-menubar-separator -mx-1 my-1 block h-px');
	}
}

@Directive({
	selector: '[hlmMenubarShortcut],hlm-menubar-shortcut',
	exportAs: 'hlmMenubarShortcut',
	hostDirectives: [{ directive: BrnMenuItemShortcut, inputs: ['id', 'keys'] }],
	host: { 'data-slot': 'menubar-shortcut' },
})
export class HlmMenubarShortcut {
	constructor() {
		classes(() => 'spartan-menubar-shortcut ms-auto');
	}
}
