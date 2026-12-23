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
			[brnFormControlInputNamed]="_single()"
			[valueElsewhere]="!_single() && !_store.placeholder()"
			[value]="_single() ? _store.values.submission()[0] : ''"
			[readOnly]="_store.control.readonly()"
			(focus)="_focused()"
		/>
		@if (!_single() && _store.control.name(); as name) {
			@for (day of _store.values.submission(); track $index) {
				<input
					type="hidden"
					[attr.form]="_store.control.form()"
					[attr.name]="name"
					[value]="day"
					[disabled]="_store.control.disabled()"
				/>
			}
		}
	`,
})
export class BrnDatePickerInputs {
	protected readonly _store = inject(BrnDatePickerStore);
	protected readonly _single = computed(() => this._store.options.mode() === 'single');
	protected readonly _id = computed(() =>
		this._store.control.name() === null || !this._single() ? `${this._store.control.controlId()}-hidden-input` : null,
	);

	protected _focused(): void {
		this._store.send({ type: 'hidden-input-focused' });
	}
}
