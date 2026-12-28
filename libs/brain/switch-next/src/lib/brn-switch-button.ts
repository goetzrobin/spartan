import { Directive, inject, untracked } from '@angular/core';
import { brnDefaultButtonType } from '@spartan-ng/brain/core';
import { BRN_FORM_CONTROL, type BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { BrnSwitchPart } from './brn-switch-part';
import { BrnSwitchProgram } from './brn-switch-program';
import { brnSwitchBlocked, injectBrnSwitch } from './brn-switch-token';

@Directive({
	selector: 'button[brnSwitchButton]',
	exportAs: 'brnSwitchButton',
	hostDirectives: [BrnSwitchPart],
	host: {
		role: 'switch',
		'[id]': '_control.controlId()',
		'[attr.data-size]': '_switch.size()',
		'[attr.aria-checked]': '_switch.checked()',
		'[attr.aria-disabled]': '_control.disabled() ? "true" : null',
		'[attr.aria-readonly]': '_control.readonly() ? "true" : null',
		'[attr.aria-required]': '_control.required() ? "true" : null',
		'[attr.aria-invalid]': '_switch.invalid() ? "true" : null',
		'[attr.aria-label]': '_switch.ariaLabel()',
		'[attr.aria-labelledby]': '_switch.labelledBy()',
		'[attr.aria-describedby]': '_switch.describedBy()',
		'[disabled]': '_control.disabled()',
		'[tabIndex]': '_switch.buttonTabIndex()',
		'(click)': '_clicked($event)',
		'(keydown.enter)': '_enterPressed($event)',
	},
})
export class BrnSwitchButton {
	protected readonly _switch = injectBrnSwitch('BrnSwitchButton');
	protected readonly _control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<boolean>;

	private readonly _program = inject(BrnSwitchProgram);

	constructor() {
		brnDefaultButtonType();
	}

	protected _clicked(event: MouseEvent): void {
		this._program.send({ type: 'pressed', checked: untracked(() => this._control.value()), cause: event });
	}

	protected _enterPressed(event: Event): void {
		if (brnSwitchBlocked(this._program.send({ type: 'enter-key-pressed' }))) event.preventDefault();
	}
}
