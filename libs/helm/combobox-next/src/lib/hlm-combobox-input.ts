import { Directive, inject } from '@angular/core';
import { BrnComboboxInput, BrnComboboxInputGroup } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmComboboxInputGroup],hlm-combobox-input-group',
	exportAs: 'hlmComboboxInputGroup',
	hostDirectives: [BrnComboboxInputGroup],
	host: { 'data-slot': 'input-group' },
})
export class HlmComboboxInputGroup {
	constructor() {
		classes(
			() =>
				'group/input-group spartan-input-group relative flex w-auto min-w-0 items-center outline-none has-[>textarea]:h-auto',
		);
	}
}

@Directive({
	selector: 'input[hlmComboboxInput]',
	exportAs: 'hlmComboboxInput',
	hostDirectives: [{ directive: BrnComboboxInput, inputs: ['id', 'disabled', 'aria-invalid'] }],
	host: { '[attr.data-slot]': '_inGroup ? "input-group-control" : "combobox-input"' },
})
export class HlmComboboxInput {
	protected readonly _inGroup = inject(HlmComboboxInputGroup, { optional: true }) !== null;

	constructor() {
		classes(() =>
			this._inGroup
				? 'spartan-input spartan-input-group-input file:text-foreground placeholder:text-muted-foreground w-full min-w-0 flex-1 outline-none file:inline-flex file:border-0 file:bg-transparent disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50'
				: 'w-auto',
		);
	}
}
