import { ChangeDetectionStrategy, Component, computed, inject, untracked } from '@angular/core';
import { BrnFormControlInput, brnFormControlAutofilled } from '@spartan-ng/brain/form-control-next';
import { brnSelectStringValue } from '@spartan-ng/brain/select-next';
import { BRN_COMBOBOX_OPTIONS } from './brn-combobox-options';
import { BrnComboboxStore } from './brn-combobox-store';

@Component({
	selector: 'brn-combobox-inputs',
	imports: [BrnFormControlInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"contents"',
	},
	template: `
		<input
			brnFormControlInput
			hiddenValue
			[brnFormControlInputNamed]="!_store.multiple()"
			[focusable]="_options.hiddenInputFocusable()"
			[autoComplete]="_options.autoComplete()"
			[valueElsewhere]="_store.multiple() && _store.selectedValues().length > 0"
			[attr.id]="_id()"
			[value]="_serializedValue()"
			[readOnly]="_store.control.readonly()"
			(focus)="onFocus()"
			(input)="onInput($event)"
		/>
		@if (_store.control.name(); as name) {
			@for (value of _serializedValues(); track $index) {
				<input
					type="hidden"
					[attr.form]="_store.control.form()"
					[attr.name]="name"
					[value]="value"
					[disabled]="_store.control.disabled()"
				/>
			}
		}
	`,
})
export class BrnComboboxInputs {
	protected readonly _store = inject(BrnComboboxStore);
	protected readonly _options = inject(BRN_COMBOBOX_OPTIONS);

	protected readonly _serializedValue = computed(() =>
		this._store.multiple() ? '' : brnSelectStringValue(this._store.control.value(), this._options.itemToStringValue()),
	);
	protected readonly _serializedValues = computed(() =>
		this._store.multiple()
			? this._store.selectedValues().map((value) => brnSelectStringValue(value, this._options.itemToStringValue()))
			: [],
	);
	protected readonly _name = computed(() => (this._store.multiple() ? null : this._store.control.name()));
	protected readonly _id = computed(() =>
		this._name() === null ? `${this._store.control.controlId()}-hidden-input` : null,
	);

	public onFocus(): void {
		this._store.send({ type: 'hidden-input-focused' });
	}

	public onInput(event: Event): void {
		brnFormControlAutofilled(
			event,
			() => untracked(this._serializedValue),
			(value) => {
				this._store.send({ type: 'hidden-input-autofilled', value, cause: event });
			},
		);
	}
}
