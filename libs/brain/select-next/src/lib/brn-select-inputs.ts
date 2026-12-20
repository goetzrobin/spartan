import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BRN_VISUALLY_HIDDEN_INPUT } from '@spartan-ng/brain/form-control-next';
import { brnSelectStringValue } from './brn-select-labels';
import { BRN_SELECT_OPTIONS } from './brn-select-options';
import { BrnSelectStore } from './brn-select-store';

@Component({
	selector: 'brn-select-inputs',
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
			[attr.form]="_select.control.form()"
			[attr.type]="_type()"
			[attr.autocomplete]="_options.autoComplete() ?? null"
			[value]="_serializedValue()"
			[disabled]="_select.control.disabled()"
			[required]="_required()"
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

	protected readonly _style = BRN_VISUALLY_HIDDEN_INPUT;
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
	protected readonly _required = computed(
		() => this._select.control.required() && !(this._select.multiple() && this._select.selectedValues().length > 0),
	);
	protected readonly _type = computed(() => {
		const submitted = this._select.control.name() !== null || this._options.autoComplete() !== undefined;
		return submitted || this._select.control.required() ? null : 'hidden';
	});

	protected _focused(): void {
		this._select.send({ type: 'hidden-input-focused' });
	}

	protected _changed(event: Event): void {
		if (event.defaultPrevented || !(event.target instanceof HTMLInputElement)) return;
		this._select.send({ type: 'autofilled', text: event.target.value, cause: event });
	}
}
