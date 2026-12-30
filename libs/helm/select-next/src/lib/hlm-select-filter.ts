import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { BrnSelectClear, BrnSelectEmpty, BrnSelectFilterProvider, BrnSelectInput } from '@spartan-ng/brain/select-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmSelectFilterProvider]',
	exportAs: 'hlmSelectFilterProvider',
	hostDirectives: [
		{
			directive: BrnSelectFilterProvider,
			inputs: ['filter', 'locale', 'value', 'defaultValue'],
			outputs: ['valueChange', 'valueChangeDetails'],
		},
	],
})
export class HlmSelectFilterProvider {}

@Directive({
	selector: 'input[hlmSelectInput]',
	exportAs: 'hlmSelectInput',
	hostDirectives: [{ directive: BrnSelectInput, inputs: ['id', 'disabled'] }],
	host: { 'data-slot': 'select-input' },
})
export class HlmSelectInput {
	constructor() {
		classes(
			() =>
				'placeholder:text-muted-foreground block h-8 w-full min-w-0 bg-transparent px-2 text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50',
		);
	}
}

@Directive({
	selector: 'button[hlmSelectClear]',
	exportAs: 'hlmSelectClear',
	hostDirectives: [{ directive: BrnSelectClear, inputs: ['disabled'] }],
	host: { 'data-slot': 'select-clear' },
})
export class HlmSelectClear {
	constructor() {
		classes(
			() =>
				'text-muted-foreground hover:text-foreground inline-flex size-6 shrink-0 items-center justify-center rounded-sm disabled:pointer-events-none disabled:opacity-50 [&_ng-icon]:pointer-events-none',
		);
	}
}

@Component({
	selector: 'hlm-select-empty',
	exportAs: 'hlmSelectEmpty',
	imports: [BrnSelectEmpty],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'data-slot': 'select-empty' },
	template: `
		<div brnSelectEmpty class="py-6 text-center text-sm empty:p-0"><ng-content /></div>
	`,
})
export class HlmSelectEmpty {
	constructor() {
		classes(() => 'block');
	}
}
