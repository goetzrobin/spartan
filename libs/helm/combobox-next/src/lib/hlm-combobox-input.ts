import { Directive } from '@angular/core';
import { BrnComboboxInput } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';
import { injectHlmComboboxInInputGroup } from './hlm-combobox-box';

@Directive({
	selector: 'input[hlmComboboxInput]',
	exportAs: 'hlmComboboxInput',
	hostDirectives: [{ directive: BrnComboboxInput, inputs: ['id', 'disabled', 'aria-invalid'] }],
	host: { '[attr.data-slot]': '_inGroup ? "input-group-control" : "combobox-input"' },
})
export class HlmComboboxInput {
	protected readonly _inGroup = injectHlmComboboxInInputGroup();

	constructor() {
		classes(() => [
			...(this._inGroup
				? [
						'spartan-input file:text-foreground placeholder:text-muted-foreground w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
						'spartan-input-group-input flex-1',
					]
				: ['w-auto']),
		]);
	}
}
