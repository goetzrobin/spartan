import { Directive, inject, input } from '@angular/core';
import { brnBooleanOrTrue } from '@spartan-ng/brain/core';
import { BRN_VISUALLY_HIDDEN_INPUT } from './brn-form-control-dom';
import { BRN_FORM_CONTROL } from './brn-form-control-token';

@Directive({
	selector: 'input[brnFormControlInput]',
	exportAs: 'brnFormControlInput',
	host: {
		'aria-hidden': 'true',
		tabindex: '-1',
		'[attr.name]': 'named() ? _control.name() : null',
		'[attr.form]': '_control.form()',
		'[disabled]': '_control.disabled()',
		'[required]': '_control.required()',
		'[style]': '_style',
	},
})
export class BrnFormControlInput {
	protected readonly _control = inject(BRN_FORM_CONTROL);
	protected readonly _style = BRN_VISUALLY_HIDDEN_INPUT;

	public readonly named = input<boolean, unknown>(true, {
		alias: 'brnFormControlInputNamed',
		transform: brnBooleanOrTrue,
	});
}
