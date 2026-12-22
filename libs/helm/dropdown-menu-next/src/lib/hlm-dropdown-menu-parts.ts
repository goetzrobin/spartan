import { Directive, booleanAttribute, input } from '@angular/core';
import {
	BrnMenuGroup,
	BrnMenuGroupLabel,
	BrnMenuItemShortcut,
	BrnMenuPopup,
	BrnMenuSeparator,
	BrnMenuTrigger,
	provideBrnMenuPortalOwner,
} from '@spartan-ng/brain/menu-next';
import { BrnPopoverPortal, provideBrnPopoverPositionerClass } from '@spartan-ng/brain/popover-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmDropdownMenuTrigger]',
	exportAs: 'hlmDropdownMenuTrigger',
	hostDirectives: [
		{
			directive: BrnMenuTrigger,
			inputs: ['id', 'disabled', 'type', 'openOnHover', 'delay', 'closeDelay', 'handle', 'payload'],
		},
	],
	host: { 'data-slot': 'dropdown-menu-trigger' },
})
export class HlmDropdownMenuTrigger {}

@Directive({
	selector: '[hlmDropdownMenuPortal]',
	exportAs: 'hlmDropdownMenuPortal',
	providers: [provideBrnMenuPortalOwner()],
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: hlmDropdownMenuPortalContext',
				'brnPopoverPortalContainer: hlmDropdownMenuPortalContainer',
			],
		},
	],
})
export class HlmDropdownMenuPortal {}

@Directive({
	selector: '[hlmDropdownMenuContent],hlm-dropdown-menu-content',
	exportAs: 'hlmDropdownMenuContent',
	providers: [
		provideBrnPopoverPositionerClass(
			'z-50 data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		),
	],
	hostDirectives: [{ directive: BrnMenuPopup, inputs: ['id', 'initialFocus', 'positionerClass'] }],
	host: { 'data-slot': 'dropdown-menu-content' },
})
export class HlmDropdownMenuContent {
	constructor() {
		classes(() => [
			'spartan-dropdown-menu-content spartan-dropdown-menu-content-logical z-50 max-h-(--available-height) origin-(--transform-origin) overflow-x-hidden overflow-y-auto outline-none data-closed:overflow-hidden',
			'spartan-dropdown-menu-content block',
		]);
	}
}

@Directive({
	selector: '[hlmDropdownMenuSubContent],hlm-dropdown-menu-sub-content',
	exportAs: 'hlmDropdownMenuSubContent',
	providers: [
		provideBrnPopoverPositionerClass(
			'z-50 data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		),
	],
	hostDirectives: [{ directive: BrnMenuPopup, inputs: ['id', 'initialFocus', 'positionerClass'] }],
	host: { 'data-slot': 'dropdown-menu-sub-content' },
})
export class HlmDropdownMenuSubContent {
	constructor() {
		classes(() => [
			'spartan-dropdown-menu-sub-content z-50 block w-auto origin-(--transform-origin) overflow-x-hidden overflow-y-auto outline-none',
			'spartan-dropdown-menu-content-logical',
		]);
	}
}

@Directive({
	selector: '[hlmDropdownMenuGroup],hlm-dropdown-menu-group',
	exportAs: 'hlmDropdownMenuGroup',
	hostDirectives: [{ directive: BrnMenuGroup, inputs: ['hidden'] }],
	host: { 'data-slot': 'dropdown-menu-group' },
})
export class HlmDropdownMenuGroup {
	constructor() {
		classes(() => 'block');
	}
}

@Directive({
	selector: '[hlmDropdownMenuLabel],hlm-dropdown-menu-label',
	exportAs: 'hlmDropdownMenuLabel',
	hostDirectives: [{ directive: BrnMenuGroupLabel, inputs: ['id', 'aria-hidden'] }],
	host: {
		'data-slot': 'dropdown-menu-label',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmDropdownMenuLabel {
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(() => 'spartan-dropdown-menu-label block');
	}
}

@Directive({
	selector: '[hlmDropdownMenuSeparator],hlm-dropdown-menu-separator',
	exportAs: 'hlmDropdownMenuSeparator',
	hostDirectives: [{ directive: BrnMenuSeparator, inputs: ['orientation'] }],
	host: { 'data-slot': 'dropdown-menu-separator' },
})
export class HlmDropdownMenuSeparator {
	constructor() {
		classes(() => 'spartan-dropdown-menu-separator block');
	}
}

@Directive({
	selector: '[hlmDropdownMenuShortcut],hlm-dropdown-menu-shortcut',
	exportAs: 'hlmDropdownMenuShortcut',
	hostDirectives: [{ directive: BrnMenuItemShortcut, inputs: ['id', 'keys'] }],
	host: { 'data-slot': 'dropdown-menu-shortcut' },
})
export class HlmDropdownMenuShortcut {
	constructor() {
		classes(() => 'spartan-dropdown-menu-shortcut');
	}
}
