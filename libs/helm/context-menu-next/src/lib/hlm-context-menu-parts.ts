import { Directive, booleanAttribute, input } from '@angular/core';
import { BrnContextMenuTrigger } from '@spartan-ng/brain/context-menu-next';
import {
	BrnMenuGroup,
	BrnMenuGroupLabel,
	BrnMenuItemShortcut,
	BrnMenuPopup,
	BrnMenuSeparator,
	provideBrnMenuPortalOwner,
} from '@spartan-ng/brain/menu-next';
import { BrnPopoverPortal, provideBrnPopoverPositionerClass } from '@spartan-ng/brain/popover-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmContextMenuTrigger]',
	exportAs: 'hlmContextMenuTrigger',
	hostDirectives: [{ directive: BrnContextMenuTrigger, inputs: ['disabled'] }],
	host: { 'data-slot': 'context-menu-trigger' },
})
export class HlmContextMenuTrigger {
	constructor() {
		classes(() => 'spartan-context-menu-trigger select-none');
	}
}

@Directive({
	selector: '[hlmContextMenuPortal]',
	exportAs: 'hlmContextMenuPortal',
	providers: [provideBrnMenuPortalOwner()],
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: hlmContextMenuPortalContext',
				'brnPopoverPortalContainer: hlmContextMenuPortalContainer',
			],
		},
	],
})
export class HlmContextMenuPortal {}

@Directive({
	selector: '[hlmContextMenuContent],hlm-context-menu-content',
	exportAs: 'hlmContextMenuContent',
	providers: [
		provideBrnPopoverPositionerClass(
			'z-50 data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		),
	],
	hostDirectives: [{ directive: BrnMenuPopup, inputs: ['id', 'initialFocus', 'positionerClass'] }],
	host: { 'data-slot': 'context-menu-content' },
})
export class HlmContextMenuContent {
	constructor() {
		classes(() => [
			'spartan-context-menu-content spartan-context-menu-content-logical z-50 max-h-(--available-height) origin-(--transform-origin) overflow-x-hidden overflow-y-auto outline-none',
			'spartan-context-menu-content block',
		]);
	}
}

@Directive({
	selector: '[hlmContextMenuSubContent],hlm-context-menu-sub-content',
	exportAs: 'hlmContextMenuSubContent',
	providers: [
		provideBrnPopoverPositionerClass(
			'z-50 data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		),
	],
	hostDirectives: [{ directive: BrnMenuPopup, inputs: ['id', 'initialFocus', 'positionerClass'] }],
	host: { 'data-slot': 'context-menu-sub-content' },
})
export class HlmContextMenuSubContent {
	constructor() {
		classes(() => [
			'spartan-context-menu-sub-content z-50 block origin-(--transform-origin) overflow-x-hidden overflow-y-auto outline-none',
			'spartan-context-menu-content-logical',
		]);
	}
}

@Directive({
	selector: '[hlmContextMenuGroup],hlm-context-menu-group',
	exportAs: 'hlmContextMenuGroup',
	hostDirectives: [{ directive: BrnMenuGroup, inputs: ['hidden'] }],
	host: { 'data-slot': 'context-menu-group' },
})
export class HlmContextMenuGroup {
	constructor() {
		classes(() => 'block');
	}
}

@Directive({
	selector: '[hlmContextMenuLabel],hlm-context-menu-label',
	exportAs: 'hlmContextMenuLabel',
	hostDirectives: [{ directive: BrnMenuGroupLabel, inputs: ['id', 'aria-hidden'] }],
	host: {
		'data-slot': 'context-menu-label',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmContextMenuLabel {
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(() => 'spartan-context-menu-label block');
	}
}

@Directive({
	selector: '[hlmContextMenuSeparator],hlm-context-menu-separator',
	exportAs: 'hlmContextMenuSeparator',
	hostDirectives: [{ directive: BrnMenuSeparator, inputs: ['orientation'] }],
	host: { 'data-slot': 'context-menu-separator' },
})
export class HlmContextMenuSeparator {
	constructor() {
		classes(() => 'spartan-context-menu-separator block');
	}
}

@Directive({
	selector: '[hlmContextMenuShortcut],hlm-context-menu-shortcut',
	exportAs: 'hlmContextMenuShortcut',
	hostDirectives: [{ directive: BrnMenuItemShortcut, inputs: ['id', 'keys'] }],
	host: { 'data-slot': 'context-menu-shortcut' },
})
export class HlmContextMenuShortcut {
	constructor() {
		classes(() => 'spartan-context-menu-shortcut');
	}
}
