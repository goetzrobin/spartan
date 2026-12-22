import { computed, inject, Injectable } from '@angular/core';
import {
	BRN_FORM_CONTROL_OWN,
	type BrnFormControlChangeReason,
	type BrnFormControlGovernor,
	type BrnFormControlSettle,
} from '@spartan-ng/brain/form-control-next';
import { BRN_SLIDER } from './brn-slider-token';
import type { BrnSliderNumericValue } from './model/brn-slider-numbers';

@Injectable()
export class BrnSliderGovernor implements BrnFormControlGovernor<BrnSliderNumericValue | null> {
	private readonly _slider = inject(BRN_SLIDER);

	public readonly governance = computed(() => BRN_FORM_CONTROL_OWN);

	public propose(
		_value: BrnSliderNumericValue | null,
		_reason: BrnFormControlChangeReason,
		_cause: Event,
		settle: BrnFormControlSettle,
	): void {
		settle('refused');
	}

	public valueChanged(): void {
		return;
	}

	public formWritten(): undefined {
		return undefined;
	}

	public disabledChanged(disabled: boolean): void {
		this._slider.send({ type: 'disabled-changed', disabled });
	}
}
