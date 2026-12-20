import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BRN_VISUALLY_HIDDEN_INPUT } from '@spartan-ng/brain/form-control-next';
import { brnSelectStringValue } from '@spartan-ng/brain/select-next';
import { BRN_COMBOBOX_OPTIONS } from './brn-combobox-options';
import { BrnComboboxStore } from './brn-combobox-store';

@Component({
	selector: 'brn-combobox-inputs',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"contents"',
	},
	template: `
		<input
			aria-hidden="true"
			tabindex="-1"
			[style]="_style"
			[attr.id]="_id()"
			[attr.name]="_name()"
			[attr.form]="_store.control.form()"
			[attr.type]="_type()"
			[attr.autocomplete]="_options.autoComplete() ?? null"
			[value]="_serializedValue()"
			[disabled]="_store.control.disabled()"
			[required]="_required()"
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

	protected readonly _style = BRN_VISUALLY_HIDDEN_INPUT;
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
	protected readonly _required = computed(
		() => this._store.control.required() && !(this._store.multiple() && this._store.selectedValues().length > 0),
	);
	protected readonly _type = computed(() => {
		const submitted = this._store.control.name() !== null || this._options.autoComplete() !== undefined;
		return submitted || this._store.control.required() ? null : 'hidden';
	});

	public onFocus(): void {
		const trigger = this._store.popover.parts
			.triggerElements()
			.find((element) => !(element instanceof HTMLInputElement));
		const target = this._store.inputInsidePopup() ? trigger : (this._store.input() ?? trigger);
		target?.focus();
	}

	public onInput(event: Event): void {
		const field = event.target;
		if (!(field instanceof HTMLInputElement)) return;
		this._store.send({ type: 'hidden-input-autofilled', value: field.value, cause: event });
	}
}
