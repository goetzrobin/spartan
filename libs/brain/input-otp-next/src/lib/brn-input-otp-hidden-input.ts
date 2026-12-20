import {
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	type OnInit,
} from '@angular/core';
import { BRN_VISUALLY_HIDDEN_INPUT } from '@spartan-ng/brain/form-control-next';
import { BRN_INPUT_OTP_GROWN_INPUT, BRN_INPUT_OTP_PINNED_INPUT } from './brn-input-otp-dom';
import { type BrnInputOtpSlotRef, injectBrnInputOtp } from './brn-input-otp-token';
import { brnInputOtpValidLength } from './model/brn-input-otp-rules';
import { brnInputOtpHiddenInputGrown } from './model/brn-input-otp-views';

@Directive({ selector: 'input[brnInputOtpHiddenField]' })
export class BrnInputOtpHiddenField implements BrnInputOtpSlotRef, OnInit {
	private readonly _root = injectBrnInputOtp('BrnInputOtpHiddenField');
	public readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._root.send({ type: 'hidden-input-removed', input: this });
	});

	ngOnInit(): void {
		this._root.send({ type: 'hidden-input-added', input: this });
	}
}

@Component({
	selector: 'brn-input-otp-hidden-input',
	imports: [BrnInputOtpHiddenField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"contents"',
	},
	template: `
		@if (_valid()) {
			<input
				brnInputOtpHiddenField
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
				[style]="_hiddenStyle()"
				(focus)="_root.send({ type: 'hidden-input-focused' })"
				(invalid)="_root.send({ type: 'hidden-input-invalid' })"
				(input)="_typed($event)"
			/>
		}
	`,
})
export class BrnInputOtpHiddenInput {
	protected readonly _root = injectBrnInputOtp('BrnInputOtpHiddenInput');
	protected readonly _hiddenStyle = computed(() => {
		if (this._root.name() !== null) return BRN_VISUALLY_HIDDEN_INPUT;
		return brnInputOtpHiddenInputGrown(this._root.state()) ? BRN_INPUT_OTP_GROWN_INPUT : BRN_INPUT_OTP_PINNED_INPUT;
	});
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
