import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BrnFormControlInput } from '@spartan-ng/brain/form-control-next';
import { BrnDatePickerStore } from './brn-date-picker-store';

@Component({
	selector: 'brn-date-picker-inputs',
	imports: [BrnFormControlInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"contents"',
	},
	template: `
		<input
			brnFormControlInput
			hiddenValue
			[attr.id]="_id()"
			[value]="_store.submission()"
			[readOnly]="_store.control.readonly()"
			(focus)="_focused()"
		/>
	`,
})
export class BrnDatePickerInputs {
	protected readonly _store = inject(BrnDatePickerStore);
	protected readonly _id = computed(() =>
		this._store.control.name() === null ? `${this._store.control.controlId()}-hidden-input` : null,
	);

	protected _focused(): void {
		this._store.send({ type: 'hidden-input-focused' });
	}
}
