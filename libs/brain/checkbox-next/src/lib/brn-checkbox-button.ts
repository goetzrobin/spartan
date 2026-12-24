import { Directive, inject, untracked } from '@angular/core';
import { brnDefaultButtonType } from '@spartan-ng/brain/core';
import { BRN_FORM_CONTROL, type BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { BrnCheckboxPart } from './brn-checkbox-part';
import { BrnCheckboxProgram } from './brn-checkbox-program';
import { injectBrnCheckbox } from './brn-checkbox-token';

@Directive({
	selector: 'button[brnCheckboxButton]',
	exportAs: 'brnCheckboxButton',
	hostDirectives: [BrnCheckboxPart],
	host: {
		role: 'checkbox',
		'[id]': '_control.controlId()',
		'[attr.aria-checked]': '_checkbox.ariaChecked()',
		'[attr.aria-disabled]': '_control.disabled() ? "true" : null',
		'[attr.aria-readonly]': '_control.readonly() ? "true" : null',
		'[attr.aria-required]': '_control.required() ? "true" : null',
		'[attr.aria-invalid]': '_checkbox.invalid() ? "true" : null',
		'[attr.aria-label]': '_checkbox.ariaLabel()',
		'[attr.aria-labelledby]': '_checkbox.labelledBy()',
		'[attr.aria-describedby]': '_checkbox.describedBy()',
		'[attr.aria-controls]': '_checkbox.controls()',
		'[attr.data-parent]': '_checkbox.parent() ? "" : null',
		'[disabled]': '_control.disabled()',
		'[tabIndex]': '_checkbox.buttonTabIndex()',
		'(click)': '_clicked($event)',
		'(keydown.enter)': '_enterPressed($event)',
		'(keyup.enter)': '_enterReleased()',
		'(blur)': '_blurred()',
	},
})
export class BrnCheckboxButton {
	protected readonly _checkbox = injectBrnCheckbox('BrnCheckboxButton');
	protected readonly _control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<boolean>;

	private readonly _program = inject(BrnCheckboxProgram);

	constructor() {
		brnDefaultButtonType();
	}

	protected _clicked(event: MouseEvent): void {
		this._program.send({ type: 'pressed', checked: untracked(() => this._control.value()), cause: event });
	}

	protected _enterPressed(event: Event): void {
		if (event.defaultPrevented) return;
		this._program.send({ type: 'enter-key-pressed' });
	}

	protected _enterReleased(): void {
		this._program.send({ type: 'enter-key-released' });
	}

	protected _blurred(): void {
		this._program.send({ type: 'button-blurred' });
	}
}
