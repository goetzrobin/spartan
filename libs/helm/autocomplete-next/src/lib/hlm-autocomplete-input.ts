import { Directive, inject } from '@angular/core';
import { BrnAutocompleteInput, BrnAutocompleteInputGroup } from '@spartan-ng/brain/autocomplete-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAutocompleteInputGroup],hlm-autocomplete-input-group',
	exportAs: 'hlmAutocompleteInputGroup',
	hostDirectives: [BrnAutocompleteInputGroup],
	host: { 'data-slot': 'input-group' },
})
export class HlmAutocompleteInputGroup {
	constructor() {
		classes(
			() =>
				'group/input-group spartan-input-group relative flex w-full min-w-0 items-center outline-none has-[>textarea]:h-auto',
		);
	}
}

@Directive({
	selector: 'input[hlmAutocompleteInput]',
	exportAs: 'hlmAutocompleteInput',
	hostDirectives: [{ directive: BrnAutocompleteInput, inputs: ['id', 'disabled', 'autocomplete', 'aria-invalid'] }],
	host: { '[attr.data-slot]': '_slot' },
})
export class HlmAutocompleteInput {
	private readonly _grouped = inject(HlmAutocompleteInputGroup, { optional: true }) !== null;
	protected readonly _slot = this._grouped ? 'input-group-control' : 'autocomplete-input';

	constructor() {
		classes(() =>
			this._grouped
				? 'spartan-input spartan-input-group-input placeholder:text-muted-foreground w-full min-w-0 flex-1 outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50'
				: 'w-auto',
		);
	}
}
