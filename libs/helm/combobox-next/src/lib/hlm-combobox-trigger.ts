import { Directive, computed, inject } from '@angular/core';
import { BrnComboboxTrigger } from '@spartan-ng/brain/combobox-next';
import { classes } from '@spartan-ng/helm/utils';
import { hlmComboboxInputGroupButton, injectHlmComboboxInInputGroup } from './hlm-combobox-box';

@Directive({
	selector: 'button[hlmComboboxTrigger]',
	exportAs: 'hlmComboboxTrigger',
	hostDirectives: [
		{ directive: BrnComboboxTrigger, inputs: ['id', 'disabled', 'aria-label', 'aria-labelledby', 'aria-invalid'] },
	],
	host: { '[attr.data-slot]': '_icon() ? "input-group-button" : "combobox-trigger"' },
})
export class HlmComboboxTrigger {
	private readonly _trigger = inject(BrnComboboxTrigger);
	private readonly _inGroup = injectHlmComboboxInInputGroup();
	/** The icon at the end of the box. A trigger that stands for the input is the field itself, and never gives way. */
	protected readonly _icon = computed(() => this._inGroup && !this._trigger.standsForInput());

	constructor() {
		classes(() => [
			...(this._icon()
				? [
						...hlmComboboxInputGroupButton(),
						'group-has-[[data-slot=combobox-clear]:not([hidden])]/input-group:hidden data-pressed:bg-transparent',
					]
				: ['spartan-combobox-trigger']),
		]);
	}
}
