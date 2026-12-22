import { Directive } from '@angular/core';
import { BrnComboboxTrigger } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';
import { hlmComboboxInputGroupButtonClasses, injectHlmComboboxInInputGroup } from './hlm-combobox-input-group';

@Directive({
	selector: 'button[hlmComboboxTrigger]',
	exportAs: 'hlmComboboxTrigger',
	hostDirectives: [{ directive: BrnComboboxTrigger, inputs: ['id', 'disabled', 'aria-invalid'] }],
	host: { '[attr.data-slot]': '_inGroup ? "input-group-button" : "combobox-trigger"' },
})
export class HlmComboboxTrigger {
	protected readonly _inGroup = injectHlmComboboxInInputGroup();

	constructor() {
		classes(() => [
			...(this._inGroup ? hlmComboboxInputGroupButtonClasses() : []),
			this._inGroup
				? 'group-has-[[data-slot=combobox-clear]:not([hidden])]/input-group:hidden data-pressed:bg-transparent'
				: '',
			'spartan-combobox-trigger',
		]);
	}
}
