import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { BRN_VISUALLY_HIDDEN_INPUT } from '@spartan-ng/brain/form-control-next';
import { BRN_INPUT_OTP_PINNED_INPUT } from './brn-input-otp-dom';
import { injectBrnInputOtp } from './brn-input-otp-token';
import { brnInputOtpValidLength } from './model/brn-input-otp-rules';

@Component({
	selector: 'brn-input-otp-hidden-input',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"contents"',
	},
	template: `
		@if (_valid()) {
			<input
				[attr.data-brn-input-otp-hidden]="_root.controlId()"
				type="text"
				aria-hidden="true"
				tabindex="-1"
				[attr.id]="_root.name() === null ? _root.controlId() + '-hidden-input' : null"
				[attr.form]="_root.form() ?? null"
				[attr.name]="_root.name()"
				[value]="_root.value()"
				[attr.autocomplete]="_root.autoComplete()"
				[attr.inputmode]="_root.inputMode()"
				[attr.minlength]="_root.length()"
				[attr.maxlength]="_root.length()"
				[attr.pattern]="_root.rootPattern()"
				[disabled]="_root.disabled()"
				[readOnly]="_root.readonly()"
				[required]="_root.required()"
				[style]="_root.name() === null ? _pinned : _style"
				(focus)="_root.send({ type: 'hidden-input-focused' })"
				(invalid)="_root.send({ type: 'hidden-input-invalid' })"
				(input)="_typed($event)"
			/>
		}
	`,
})
export class BrnInputOtpHiddenInput {
	protected readonly _root = injectBrnInputOtp('BrnInputOtpHiddenInput');
	protected readonly _style = BRN_VISUALLY_HIDDEN_INPUT;
	protected readonly _pinned = BRN_INPUT_OTP_PINNED_INPUT;
	protected readonly _valid = computed(() => brnInputOtpValidLength(this._root.length()));

	protected _typed(event: Event): void {
		const target = event.target;
		if (!(target instanceof HTMLInputElement)) return;
		this._root.send({
			type: 'hidden-input-typed',
			text: target.value,
			prevented: event.defaultPrevented,
			cause: event,
		});
	}
}
