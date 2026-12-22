import { Injectable, computed, inject, untracked } from '@angular/core';
import {
	BRN_FORM_CONTROL_OWN,
	type BrnFormControlChangeReason,
	type BrnFormControlGovernor,
	type BrnFormControlSettle,
	type BrnFormControlValueSource,
} from '@spartan-ng/brain/form-control-next';
import { brnSelectedValueOf } from './brn-select-labels';
import { BRN_SELECT_OPTIONS } from './brn-select-options';
import { BrnSelectStore } from './brn-select-store';

@Injectable()
export class BrnSelectGovernor implements BrnFormControlGovernor<unknown> {
	private readonly _store = inject(BrnSelectStore);
	private readonly _options = inject(BRN_SELECT_OPTIONS);

	public readonly governance = computed(() => BRN_FORM_CONTROL_OWN);
	public readonly disabledChanged = (): undefined => undefined;

	public propose(
		_value: unknown,
		_reason: BrnFormControlChangeReason,
		_cause: Event,
		settle: BrnFormControlSettle,
	): void {
		settle('refused');
	}

	public valueChanged(value: unknown, source: BrnFormControlValueSource): void {
		this._store.send({
			type: 'value-changed',
			value: brnSelectedValueOf(value, untracked(this._store.multiple)),
			source,
		});
	}

	public formWritten(value: unknown): void {
		this._store.send({ type: 'form-written', value: brnSelectedValueOf(value, untracked(this._store.multiple)) });
	}

	public modeChanged(): void {
		const value = untracked(this._store.control.value);
		this._store.send({ type: 'mode-changed', value: brnSelectedValueOf(value, untracked(this._options.multiple)) });
	}
}
