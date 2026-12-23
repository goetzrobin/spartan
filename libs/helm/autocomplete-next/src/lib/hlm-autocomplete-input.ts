import { Directive } from '@angular/core';
import { BrnAutocompleteInput, BrnAutocompleteInputGroup } from '@spartan-ng/brain/autocomplete-next';
import { classes } from '@spartan-ng/helm/utils';
import { injectHlmAutocompleteInInputGroup, provideHlmAutocompleteBox } from './hlm-autocomplete-box';

@Directive({
	selector: '[hlmAutocompleteInputGroup],hlm-autocomplete-input-group',
	exportAs: 'hlmAutocompleteInputGroup',
	providers: [provideHlmAutocompleteBox('input-group')],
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
	hostDirectives: [
		{ directive: BrnAutocompleteInput, inputs: ['id', 'disabled', 'autocomplete', 'aria-invalid', 'aria-describedby'] },
	],
	host: { '[attr.data-slot]': '_slot' },
})
export class HlmAutocompleteInput {
	private readonly _grouped = injectHlmAutocompleteInInputGroup();
	protected readonly _slot = this._grouped ? 'input-group-control' : 'autocomplete-input';

	constructor() {
		classes(() =>
			this._grouped
				? [
						'spartan-input file:text-foreground placeholder:text-muted-foreground w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
						'spartan-input-group-input flex-1',
					]
				: 'w-auto',
		);
	}
}
