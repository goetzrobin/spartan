import { Directive, ElementRef, booleanAttribute, computed, inject, input } from '@angular/core';
import type { BrnFilterModality } from '@spartan-ng/brain/filter-next';
import { BrnComboboxStore } from './brn-combobox-store';

@Directive({
	selector: '[brnComboboxChips]',
	exportAs: 'brnComboboxChips',
	host: {
		'[attr.role]': '_store.selectedValues().length > 0 ? "toolbar" : null',
	},
})
export class BrnComboboxChips {
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _store = inject(BrnComboboxStore);

	public indexOf(chip: HTMLElement): number {
		return Array.from(this.element.querySelectorAll('[brnComboboxChip]')).indexOf(chip);
	}
}

@Directive({
	selector: '[brnComboboxChip]',
	exportAs: 'brnComboboxChip',
	host: {
		tabindex: '-1',
		'[attr.aria-disabled]': '_store.control.disabled() ? "true" : null',
		'[attr.aria-readonly]': '_store.control.readonly() ? "true" : null',
		'[attr.data-disabled]': '_store.control.disabled() ? "" : null',
	},
})
export class BrnComboboxChip {
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _store = inject(BrnComboboxStore);
	private readonly _chips = inject(BrnComboboxChips);

	public index(): number {
		return this._chips.indexOf(this.element);
	}
}

@Directive({
	selector: 'button[brnComboboxChipRemove]',
	exportAs: 'brnComboboxChipRemove',
	host: {
		type: 'button',
		tabindex: '-1',
		'[attr.aria-disabled]': '_disabled() || _store.control.readonly() ? "true" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'(mousedown)': 'onMouseDown($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnComboboxChipRemove {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _store = inject(BrnComboboxStore);
	private readonly _chip = inject(BrnComboboxChip);
	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());

	protected onMouseDown(event: MouseEvent): void {
		event.preventDefault();
	}

	protected onClick(event: MouseEvent): void {
		this._pressed(event, event.detail === 0 ? 'keyboard' : 'pointer');
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.key === 'Enter' || event.key === ' ') this._pressed(event, 'keyboard');
	}

	private _pressed(event: Event, modality: BrnFilterModality): void {
		const result = this._store.send({
			type: 'chip-remove-pressed',
			index: this._chip.index(),
			modality,
			disabled: this.disabled(),
			cause: event,
		});
		if (result.preventDefault) event.preventDefault();
		if (result.stopPropagation) event.stopPropagation();
	}
}
