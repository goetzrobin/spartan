import { Directive } from '@angular/core';
import {
	BrnAutocompleteClear,
	BrnAutocompleteEmpty,
	BrnAutocompleteSeparator,
	BrnAutocompleteTrigger,
} from '@spartan-ng/brain/autocomplete-next';
import { buttonVariants } from '@spartan-ng/helm/button';
import { classes } from '@spartan-ng/helm/utils';
import { injectHlmAutocompleteInInputGroup } from './hlm-autocomplete-box';

const TRIGGER_IN_INPUT_GROUP =
	'group-has-[[data-slot=autocomplete-clear]:not([hidden])]/input-group:hidden data-popup-open:bg-transparent';

@Directive({
	selector: '[hlmAutocompleteEmpty],hlm-autocomplete-empty',
	exportAs: 'hlmAutocompleteEmpty',
	hostDirectives: [BrnAutocompleteEmpty],
	host: { 'data-slot': 'autocomplete-empty' },
})
export class HlmAutocompleteEmpty {
	constructor() {
		classes(() => 'spartan-autocomplete-empty');
	}
}

@Directive({
	selector: 'button[hlmAutocompleteClear]',
	exportAs: 'hlmAutocompleteClear',
	hostDirectives: [{ directive: BrnAutocompleteClear, inputs: ['disabled', 'tabindex'] }],
	host: { 'data-slot': 'autocomplete-clear' },
})
export class HlmAutocompleteClear {
	constructor() {
		classes(() => [
			buttonVariants({ variant: 'ghost' }),
			'spartan-input-group-button flex items-center shadow-none',
			'spartan-input-group-button-size-icon-xs',
		]);
	}
}

@Directive({
	selector: 'button[hlmAutocompleteTrigger]',
	exportAs: 'hlmAutocompleteTrigger',
	hostDirectives: [
		{ directive: BrnAutocompleteTrigger, inputs: ['id', 'disabled', 'aria-invalid', 'aria-describedby'] },
	],
	host: { 'data-slot': 'autocomplete-trigger' },
})
export class HlmAutocompleteTrigger {
	private readonly _grouped = injectHlmAutocompleteInInputGroup();

	constructor() {
		classes(() =>
			this._grouped
				? [
						buttonVariants({ variant: 'ghost' }),
						'spartan-input-group-button flex items-center shadow-none',
						'spartan-input-group-button-size-icon-xs',
						'spartan-combobox-trigger',
						TRIGGER_IN_INPUT_GROUP,
					]
				: 'spartan-combobox-trigger',
		);
	}
}

@Directive({
	selector: '[hlmAutocompleteSeparator],hlm-autocomplete-separator',
	exportAs: 'hlmAutocompleteSeparator',
	hostDirectives: [{ directive: BrnAutocompleteSeparator, inputs: ['orientation'] }],
	host: { 'data-slot': 'autocomplete-separator' },
})
export class HlmAutocompleteSeparator {
	constructor() {
		classes(() => 'spartan-autocomplete-separator');
	}
}
