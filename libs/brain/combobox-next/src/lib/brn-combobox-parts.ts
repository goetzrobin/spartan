import { Directive, booleanAttribute, computed, inject, input } from '@angular/core';
import { BrnComboboxStore } from './brn-combobox-store';

@Directive({
	selector: '[brnComboboxEmpty]',
	exportAs: 'brnComboboxEmpty',
	host: {
		role: 'status',
		'aria-live': 'polite',
		'aria-atomic': 'true',
		'[attr.hidden]': '_store.empty() ? null : ""',
	},
})
export class BrnComboboxEmpty {
	protected readonly _store = inject(BrnComboboxStore);
}

@Directive({
	selector: 'button[brnComboboxClear]',
	exportAs: 'brnComboboxClear',
	host: {
		type: 'button',
		tabindex: '-1',
		'[attr.hidden]': '_shown() ? null : ""',
		'[attr.disabled]': '_disabled() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'(mousedown)': 'onMouseDown($event)',
		'(click)': 'onClick($event)',
	},
})
export class BrnComboboxClear {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _store = inject(BrnComboboxStore);
	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());
	protected readonly _shown = computed(() => this._store.filled() || this._store.inputValue() !== '');

	protected onMouseDown(event: MouseEvent): void {
		event.preventDefault();
	}

	protected onClick(event: MouseEvent): void {
		if (this._disabled()) return;
		this._store.send({ type: 'clear-pressed', cause: event });
	}
}
