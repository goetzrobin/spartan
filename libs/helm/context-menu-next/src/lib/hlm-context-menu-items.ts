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
import { provideHlmContextMenuSubTriggerConfigLayer } from './hlm-context-menu.token';

export type HlmContextMenuItemVariant = 'default' | 'destructive';

@Directive({
	selector: '[hlmContextMenuItem],hlm-context-menu-item',
	exportAs: 'hlmContextMenuItem',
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
		'data-slot': 'context-menu-item',
		'[attr.data-variant]': 'variant()',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmContextMenuItem {
	public readonly variant = input<HlmContextMenuItemVariant>('default');
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(
			() =>
				'spartan-context-menu-item group/context-menu-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Directive({
	selector: '[hlmContextMenuCheckboxItem],hlm-context-menu-checkbox-item',
	exportAs: 'hlmContextMenuCheckboxItem',
	hostDirectives: [
		{
			directive: BrnMenuCheckboxItem,
			inputs: ['checked', 'defaultChecked'],
			outputs: ['checkedChange', 'checkedChangeDetails'],
		},
	],
	host: {
		'data-slot': 'context-menu-checkbox-item',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmContextMenuCheckboxItem {
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(
			() =>
				'spartan-context-menu-checkbox-item group/context-menu-checkbox relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Component({
	selector: 'hlm-context-menu-checkbox-item-indicator',
	exportAs: 'hlmContextMenuCheckboxItemIndicator',
	imports: [NgIcon],
	providers: [provideIcons({ lucideCheck })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'data-slot': 'context-menu-checkbox-item-indicator', 'aria-hidden': 'true' },
	template: `
		<ng-icon name="lucideCheck" />
	`,
})
export class HlmContextMenuCheckboxItemIndicator {
	constructor() {
		classes(
			() =>
				'spartan-context-menu-item-indicator pointer-events-none opacity-0 group-data-checked/context-menu-checkbox:opacity-100',
		);
	}
}

@Directive({
	selector: '[hlmContextMenuRadioGroup],hlm-context-menu-radio-group',
	exportAs: 'hlmContextMenuRadioGroup',
	hostDirectives: [
		{
			directive: BrnMenuRadioGroup,
			inputs: ['value', 'defaultValue', 'disabled'],
			outputs: ['valueChange', 'valueChangeDetails'],
		},
	],
	host: { 'data-slot': 'context-menu-radio-group' },
})
export class HlmContextMenuRadioGroup {
	constructor() {
		classes(() => 'block');
	}
}

@Directive({
	selector: '[hlmContextMenuRadioItem],hlm-context-menu-radio-item',
	exportAs: 'hlmContextMenuRadioItem',
	hostDirectives: [{ directive: BrnMenuRadioItem, inputs: ['value'] }],
	host: {
		'data-slot': 'context-menu-radio-item',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmContextMenuRadioItem {
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(
			() =>
				'spartan-context-menu-radio-item group/context-menu-radio relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Component({
	selector: 'hlm-context-menu-radio-item-indicator',
	exportAs: 'hlmContextMenuRadioItemIndicator',
	imports: [NgIcon],
	providers: [provideIcons({ lucideCheck })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'data-slot': 'context-menu-radio-item-indicator', 'aria-hidden': 'true' },
	template: `
		<ng-icon name="lucideCheck" />
	`,
})
export class HlmContextMenuRadioItemIndicator {
	constructor() {
		classes(
			() =>
				'spartan-context-menu-item-indicator pointer-events-none opacity-0 group-data-checked/context-menu-radio:opacity-100',
		);
	}
}

@Directive({
	selector: '[hlmContextMenuSubTrigger],hlm-context-menu-sub-trigger',
	exportAs: 'hlmContextMenuSubTrigger',
	providers: [provideHlmContextMenuSubTriggerConfigLayer()],
	hostDirectives: [
		{
			directive: BrnSubmenuTrigger,
			inputs: ['id', 'openOnHover', 'delay', 'closeDelay', 'closeOnPointerReversal'],
		},
	],
	host: {
		'data-slot': 'context-menu-sub-trigger',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmContextMenuSubTrigger {
	public readonly inset = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		classes(
			() =>
				'spartan-context-menu-sub-trigger data-popup-open:bg-accent data-popup-open:text-accent-foreground flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Component({
	selector: 'hlm-context-menu-sub-trigger-indicator',
	exportAs: 'hlmContextMenuSubTriggerIndicator',
	imports: [NgIcon],
	providers: [provideIcons({ lucideChevronRight })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'aria-hidden': 'true' },
	template: `
		<ng-icon name="lucideChevronRight" class="text-[length:--spacing(4)] rtl:rotate-180" />
	`,
})
export class HlmContextMenuSubTriggerIndicator {
	constructor() {
		classes(() => 'ms-auto flex items-center justify-center');
	}
}
