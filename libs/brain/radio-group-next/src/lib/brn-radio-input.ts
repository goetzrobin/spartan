import { ChangeDetectionStrategy, Component, type ElementRef, inject, viewChild } from '@angular/core';
import { BRN_VISUALLY_HIDDEN_INPUT } from '@spartan-ng/brain/form-control-next';
import { BRN_RADIO_GROUP, type BrnRadioRef, injectBrnRadio } from './brn-radio-group-token';
import type { BrnRadioFacts } from './model/brn-radio-group-model';

@Component({
	selector: 'brn-radio-input',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"contents"',
	},
	template: `
		<input
			#input
			type="radio"
			aria-hidden="true"
			tabindex="-1"
			[attr.name]="_group?.name() ?? null"
			[attr.form]="_group?.form() ?? null"
			[attr.value]="_radio.serializedValue()"
			[attr.checked]="_radio.checked() ? '' : null"
			[checked]="_radio.checked()"
			[disabled]="_radio.disabled()"
			[required]="_radio.required()"
			[readOnly]="_radio.readonly()"
			[style]="_style"
			(click)="_clicked($event)"
			(focus)="_focused()"
		/>
	`,
})
export class BrnRadioInput {
	protected readonly _radio = injectBrnRadio('BrnRadioInput');
	protected readonly _group = inject(BRN_RADIO_GROUP, { optional: true });
	protected readonly _style = BRN_VISUALLY_HIDDEN_INPUT;

	public readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

	protected _clicked(event: MouseEvent): void {
		event.stopPropagation();
		event.preventDefault();
		this._group?.send({ type: 'native-input-clicked', facts: this._facts(), cause: event });
	}

	protected _focused(): void {
		this._group?.send({ type: 'native-input-focused', facts: this._facts() });
	}

	private _facts(): BrnRadioFacts<BrnRadioRef, unknown> {
		return { radio: this._radio, value: this._radio.value(), blocked: this._radio.blocked() };
	}
}
