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
import { provideHlmMenubarSubTriggerConfigLayer } from './hlm-menubar.token';

export type HlmMenubarItemVariant = 'default' | 'destructive';

@Directive({
	selector: '[hlmMenubarItem],hlm-menubar-item',
	exportAs: 'hlmMenubarItem',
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
		'data-slot': 'menubar-item',
		'[attr.data-variant]': 'variant()',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmMenubarItem {
	public readonly variant = input<HlmMenubarItemVariant>('default');
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(
			() =>
				'spartan-menubar-item group/menubar-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Directive({
	selector: '[hlmMenubarCheckboxItem],hlm-menubar-checkbox-item',
	exportAs: 'hlmMenubarCheckboxItem',
	hostDirectives: [
		{
			directive: BrnMenuCheckboxItem,
			inputs: ['checked', 'defaultChecked'],
			outputs: ['checkedChange', 'checkedChangeDetails'],
		},
	],
	host: {
		'data-slot': 'menubar-checkbox-item',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmMenubarCheckboxItem {
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(
			() =>
				'spartan-menubar-checkbox-item group/menubar-checkbox relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Component({
	selector: 'hlm-menubar-checkbox-item-indicator',
	exportAs: 'hlmMenubarCheckboxItemIndicator',
	imports: [NgIcon],
	providers: [provideIcons({ lucideCheck })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'data-slot': 'menubar-checkbox-item-indicator', 'aria-hidden': 'true' },
	template: `
		<ng-icon name="lucideCheck" />
	`,
})
export class HlmMenubarCheckboxItemIndicator {
	constructor() {
		classes(
			() =>
				'spartan-menubar-checkbox-item-indicator pointer-events-none absolute flex items-center justify-center opacity-0 group-data-checked/menubar-checkbox:opacity-100',
		);
	}
}

@Directive({
	selector: '[hlmMenubarRadioGroup],hlm-menubar-radio-group',
	exportAs: 'hlmMenubarRadioGroup',
	hostDirectives: [
		{
			directive: BrnMenuRadioGroup,
			inputs: ['value', 'defaultValue', 'disabled'],
			outputs: ['valueChange', 'valueChangeDetails'],
		},
	],
	host: { 'data-slot': 'menubar-radio-group' },
})
export class HlmMenubarRadioGroup {
	constructor() {
		classes(() => 'block');
	}
}

@Directive({
	selector: '[hlmMenubarRadioItem],hlm-menubar-radio-item',
	exportAs: 'hlmMenubarRadioItem',
	hostDirectives: [{ directive: BrnMenuRadioItem, inputs: ['value'] }],
	host: {
		'data-slot': 'menubar-radio-item',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmMenubarRadioItem {
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(
			() =>
				'spartan-menubar-radio-item group/menubar-radio relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Component({
	selector: 'hlm-menubar-radio-item-indicator',
	exportAs: 'hlmMenubarRadioItemIndicator',
	imports: [NgIcon],
	providers: [provideIcons({ lucideCheck })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'data-slot': 'menubar-radio-item-indicator', 'aria-hidden': 'true' },
	template: `
		<ng-icon name="lucideCheck" />
	`,
})
export class HlmMenubarRadioItemIndicator {
	constructor() {
		classes(
			() =>
				'spartan-menubar-radio-item-indicator pointer-events-none absolute flex items-center justify-center opacity-0 group-data-checked/menubar-radio:opacity-100',
		);
	}
}

@Directive({
	selector: '[hlmMenubarSubTrigger],hlm-menubar-sub-trigger',
	exportAs: 'hlmMenubarSubTrigger',
	providers: [provideHlmMenubarSubTriggerConfigLayer()],
	hostDirectives: [
		{
			directive: BrnSubmenuTrigger,
			inputs: ['id', 'openOnHover', 'delay', 'closeDelay', 'closeOnPointerReversal'],
		},
	],
	host: {
		'data-slot': 'menubar-sub-trigger',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmMenubarSubTrigger {
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(
			() =>
				'spartan-menubar-sub-trigger data-popup-open:bg-accent data-popup-open:text-accent-foreground flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Component({
	selector: 'hlm-menubar-sub-trigger-indicator',
	exportAs: 'hlmMenubarSubTriggerIndicator',
	imports: [NgIcon],
	providers: [provideIcons({ lucideChevronRight })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'aria-hidden': 'true' },
	template: `
		<ng-icon name="lucideChevronRight" class="text-[length:--spacing(4)] rtl:rotate-180" />
	`,
})
export class HlmMenubarSubTriggerIndicator {
	constructor() {
		classes(() => 'ms-auto flex items-center justify-center');
	}
}
