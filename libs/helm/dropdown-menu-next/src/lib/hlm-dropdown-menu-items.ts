import { ChangeDetectionStrategy, Component, Directive, booleanAttribute, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideChevronRight } from '@ng-icons/lucide';
import {
	BrnMenuCheckboxItem,
	BrnMenuItem,
	BrnMenuRadioGroup,
	BrnMenuRadioItem,
	BrnSubmenuTrigger,
} from '@spartan-ng/brain/menu-next';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmDropdownMenuSubTriggerConfigLayer } from './hlm-dropdown-menu.token';

export type HlmDropdownMenuItemVariant = 'default' | 'destructive';

@Directive({
	selector: '[hlmDropdownMenuItem],hlm-dropdown-menu-item',
	exportAs: 'hlmDropdownMenuItem',
	hostDirectives: [
		{
			directive: BrnMenuItem,
			inputs: [
				'hidden',
				'disabled',
				'focusableWhenDisabled',
				'closeOnClick',
				'label',
				'aria-describedby',
				'aria-keyshortcuts',
			],
			outputs: ['activateDetails'],
		},
	],
	host: {
		'data-slot': 'dropdown-menu-item',
		'[attr.data-variant]': 'variant()',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmDropdownMenuItem {
	public readonly variant = input<HlmDropdownMenuItemVariant>('default');
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(
			() =>
				'spartan-dropdown-menu-item group/dropdown-menu-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Directive({
	selector: '[hlmDropdownMenuCheckboxItem],hlm-dropdown-menu-checkbox-item',
	exportAs: 'hlmDropdownMenuCheckboxItem',
	hostDirectives: [
		{
			directive: BrnMenuCheckboxItem,
			inputs: ['checked', 'defaultChecked'],
			outputs: ['checkedChangeDetails', 'checkedChange'],
		},
	],
	host: {
		'data-slot': 'dropdown-menu-checkbox-item',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmDropdownMenuCheckboxItem {
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(
			() =>
				'spartan-dropdown-menu-checkbox-item group/dropdown-menu-checkbox relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Component({
	selector: 'hlm-dropdown-menu-checkbox-item-indicator',
	exportAs: 'hlmDropdownMenuCheckboxItemIndicator',
	imports: [NgIcon],
	providers: [provideIcons({ lucideCheck })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'data-slot': 'dropdown-menu-checkbox-item-indicator', 'aria-hidden': 'true' },
	template: `
		<ng-icon name="lucideCheck" />
	`,
})
export class HlmDropdownMenuCheckboxItemIndicator {
	constructor() {
		classes(
			() =>
				'spartan-dropdown-menu-item-indicator pointer-events-none opacity-0 group-data-checked/dropdown-menu-checkbox:opacity-100',
		);
	}
}

@Directive({
	selector: '[hlmDropdownMenuRadioGroup],hlm-dropdown-menu-radio-group',
	exportAs: 'hlmDropdownMenuRadioGroup',
	hostDirectives: [
		{
			directive: BrnMenuRadioGroup,
			inputs: ['value', 'defaultValue', 'disabled'],
			outputs: ['valueChangeDetails', 'valueChange'],
		},
	],
	host: { 'data-slot': 'dropdown-menu-radio-group' },
})
export class HlmDropdownMenuRadioGroup {
	constructor() {
		classes(() => 'block');
	}
}

@Directive({
	selector: '[hlmDropdownMenuRadioItem],hlm-dropdown-menu-radio-item',
	exportAs: 'hlmDropdownMenuRadioItem',
	hostDirectives: [{ directive: BrnMenuRadioItem, inputs: ['value'] }],
	host: {
		'data-slot': 'dropdown-menu-radio-item',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmDropdownMenuRadioItem {
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(
			() =>
				'spartan-dropdown-menu-radio-item group/dropdown-menu-radio relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Component({
	selector: 'hlm-dropdown-menu-radio-item-indicator',
	exportAs: 'hlmDropdownMenuRadioItemIndicator',
	imports: [NgIcon],
	providers: [provideIcons({ lucideCheck })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'data-slot': 'dropdown-menu-radio-item-indicator', 'aria-hidden': 'true' },
	template: `
		<ng-icon name="lucideCheck" />
	`,
})
export class HlmDropdownMenuRadioItemIndicator {
	constructor() {
		classes(
			() =>
				'spartan-dropdown-menu-item-indicator pointer-events-none opacity-0 group-data-checked/dropdown-menu-radio:opacity-100',
		);
	}
}

@Directive({
	selector: '[hlmDropdownMenuSubTrigger],hlm-dropdown-menu-sub-trigger',
	exportAs: 'hlmDropdownMenuSubTrigger',
	providers: [provideHlmDropdownMenuSubTriggerConfigLayer()],
	hostDirectives: [
		{
			directive: BrnSubmenuTrigger,
			inputs: ['id', 'openOnHover', 'delay', 'closeDelay', 'closeOnPointerReversal'],
		},
	],
	host: {
		'data-slot': 'dropdown-menu-sub-trigger',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmDropdownMenuSubTrigger {
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(
			() =>
				'spartan-dropdown-menu-item group/dropdown-menu-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
		classes(() => 'data-popup-open:bg-accent data-popup-open:text-accent-foreground');
	}
}

@Component({
	selector: 'hlm-dropdown-menu-sub-trigger-indicator',
	exportAs: 'hlmDropdownMenuSubTriggerIndicator',
	imports: [NgIcon],
	providers: [provideIcons({ lucideChevronRight })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'aria-hidden': 'true' },
	template: `
		<ng-icon name="lucideChevronRight" class="text-[length:--spacing(4)] rtl:rotate-180" />
	`,
})
export class HlmDropdownMenuSubTriggerIndicator {
	constructor() {
		classes(() => 'ms-auto flex items-center justify-center');
	}
}
