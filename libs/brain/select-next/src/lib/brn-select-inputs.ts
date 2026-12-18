import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BrnFormControlInput } from '@spartan-ng/brain/form-control-next';
import { BRN_SELECT_OPTIONS, BrnSelectStore } from './brn-select-store';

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
			[attr.id]="_id()"
			[attr.type]="_type()"
			[attr.autocomplete]="_options.autoComplete() ?? null"
			[value]="_select.serializedValue()"
			[readOnly]="_select.control.readonly()"
			(focus)="_focused()"
			(change)="_changed($event)"
		/>
	`,
})
export class BrnSelectInputs {
	protected readonly _select = inject(BrnSelectStore);
	protected readonly _options = inject(BRN_SELECT_OPTIONS);

	protected readonly _id = computed(() =>
		this._select.control.name() === null ? `${this._select.control.controlId()}-hidden-input` : null,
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
