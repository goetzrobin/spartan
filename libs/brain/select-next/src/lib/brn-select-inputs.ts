import { ChangeDetectionStrategy, Component, computed, inject, untracked } from '@angular/core';
import { BrnFormControlInput, brnFormControlAutofilled } from '@spartan-ng/brain/form-control-next';
import { brnSelectStringValue } from './brn-select-labels';
import { BRN_SELECT_OPTIONS } from './brn-select-options';
import { BrnSelectStore } from './brn-select-store';

@Component({
	selector: 'brn-select-inputs',
	imports: [BrnFormControlInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"contents"',
	},
	template: `
		<input
			brnFormControlInput
			hiddenValue
			[brnFormControlInputNamed]="!_select.multiple()"
			[focusable]="_options.hiddenInputFocusable()"
			[autoComplete]="_options.autoComplete()"
			[valueElsewhere]="_select.multiple() && _select.selectedValues().length > 0"
			[attr.id]="_id()"
			[value]="_serializedValue()"
			[readOnly]="_select.control.readonly()"
			(focus)="_focused()"
			(change)="_changed($event)"
		/>
		@if (_select.control.name(); as name) {
			@for (value of _serializedValues(); track $index) {
				<input
					type="hidden"
					[attr.form]="_select.control.form()"
					[attr.name]="name"
					[value]="value"
					[disabled]="_select.control.disabled()"
				/>
			}
		}
	`,
})
export class BrnSelectInputs {
	protected readonly _select = inject(BrnSelectStore);
	protected readonly _options = inject(BRN_SELECT_OPTIONS);

	protected readonly _serializedValue = computed(() =>
		this._select.multiple()
			? ''
			: brnSelectStringValue(this._select.control.value(), this._options.itemToStringValue()),
	);
	protected readonly _serializedValues = computed(() =>
		this._select.multiple()
			? this._select.selectedValues().map((value) => brnSelectStringValue(value, this._options.itemToStringValue()))
			: [],
	);
	protected readonly _name = computed(() => (this._select.multiple() ? null : this._select.control.name()));
	protected readonly _id = computed(() =>
		this._name() === null ? `${this._select.control.controlId()}-hidden-input` : null,
	);

	protected _focused(): void {
		this._select.send({ type: 'hidden-input-focused' });
	}

	protected _changed(event: Event): void {
		if (event.defaultPrevented) return;
		brnFormControlAutofilled(
			event,
			() => untracked(this._serializedValue),
			(text) => {
				this._select.send({ type: 'autofilled', text, cause: event });
			},
		);
	}
}
