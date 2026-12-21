import { ChangeDetectionStrategy, Component, computed, inject, untracked } from '@angular/core';
import { BRN_VISUALLY_HIDDEN_INPUT } from '@spartan-ng/brain/form-control-next';
import { BrnAutocompleteStore } from './brn-autocomplete-store';

@Component({
	selector: 'brn-autocomplete-inputs',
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
			[value]="_store.inputValue()"
			[disabled]="_store.control.disabled()"
			[required]="_store.control.required()"
			[readOnly]="_store.control.readonly()"
			(focus)="onFocus()"
			(input)="onInput($event)"
		/>
	`,
})
export class BrnAutocompleteInputs {
	protected readonly _store = inject(BrnAutocompleteStore);

	protected readonly _style = BRN_VISUALLY_HIDDEN_INPUT;
	protected readonly _name = computed(() => (this._store.hiddenInputOwnsValue() ? this._store.control.name() : null));
	protected readonly _id = computed(() =>
		this._name() === null ? `${this._store.control.controlId()}-hidden-input` : null,
	);
	protected readonly _type = computed(() =>
		this._store.control.name() !== null || this._store.control.required() ? null : 'hidden',
	);

	public onFocus(): void {
		this._store.send({ type: 'hidden-input-focused' });
	}

	public onInput(event: Event): void {
		const field = event.target;
		if (!(field instanceof HTMLInputElement)) return;
		this._store.send({ type: 'hidden-input-autofilled', value: field.value, cause: event });
		field.value = untracked(this._store.inputValue);
	}
}
