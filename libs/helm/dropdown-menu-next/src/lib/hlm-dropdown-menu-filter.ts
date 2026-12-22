import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import {
	BrnMenuClear,
	BrnMenuEmpty,
	BrnMenuFilterProvider,
	BrnMenuInput,
	BrnMenuList,
} from '@spartan-ng/brain/menu-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmDropdownMenuFilterProvider]',
	exportAs: 'hlmDropdownMenuFilterProvider',
	hostDirectives: [
		{
			directive: BrnMenuFilterProvider,
			inputs: ['filter', 'autoHighlight', 'locale', 'value', 'defaultValue'],
			outputs: ['valueChange', 'valueChangeDetails'],
		},
	],
})
export class HlmDropdownMenuFilterProvider {}

@Directive({
	selector: 'input[hlmDropdownMenuInput]',
	exportAs: 'hlmDropdownMenuInput',
	hostDirectives: [{ directive: BrnMenuInput, inputs: ['id', 'disabled'] }],
	host: { 'data-slot': 'dropdown-menu-input' },
})
export class HlmDropdownMenuInput {
	constructor() {
		classes(
			() =>
				'placeholder:text-muted-foreground block h-8 min-w-0 flex-1 bg-transparent px-2 text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50',
		);
	}
}

@Directive({
	selector: 'button[hlmDropdownMenuClear]',
	exportAs: 'hlmDropdownMenuClear',
	hostDirectives: [{ directive: BrnMenuClear, inputs: ['disabled'] }],
	host: { 'data-slot': 'dropdown-menu-clear' },
})
export class HlmDropdownMenuClear {
	constructor() {
		classes(
			() =>
				'text-muted-foreground hover:text-foreground inline-flex size-6 shrink-0 items-center justify-center rounded-sm disabled:pointer-events-none disabled:opacity-50 [&_ng-icon]:pointer-events-none',
		);
	}
}

@Directive({
	selector: '[hlmDropdownMenuList],hlm-dropdown-menu-list',
	exportAs: 'hlmDropdownMenuList',
	hostDirectives: [{ directive: BrnMenuList, inputs: ['id'] }],
	host: { 'data-slot': 'dropdown-menu-list' },
})
export class HlmDropdownMenuList {
	constructor() {
		classes(() => [
			'no-scrollbar block max-h-72 scroll-py-1 overflow-x-hidden overflow-y-auto outline-hidden',
			'**:data-highlighted:bg-accent **:data-highlighted:text-accent-foreground **:data-highlighted:data-[variant=destructive]:bg-destructive/10 **:data-highlighted:data-[variant=destructive]:text-destructive',
		]);
	}
}

@Component({
	selector: 'hlm-dropdown-menu-empty',
	exportAs: 'hlmDropdownMenuEmpty',
	imports: [BrnMenuEmpty],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'data-slot': 'dropdown-menu-empty' },
	template: `
		<div brnMenuEmpty class="py-6 text-center text-sm empty:p-0"><ng-content /></div>
	`,
})
export class HlmDropdownMenuEmpty {
	constructor() {
		classes(() => 'block');
	}
}
