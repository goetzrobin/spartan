import { Directive, ElementRef, booleanAttribute, computed, inject, input } from '@angular/core';
import { brnTextDirectionOf } from '@spartan-ng/brain/core';
import type { BrnFilterModality } from '@spartan-ng/brain/filter-next';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { brnComboboxKeyHandled, brnComboboxModifiers } from './brn-combobox-keys';
import { BrnComboboxStore } from './brn-combobox-store';
import type { BrnComboboxResult } from './model/brn-combobox-model';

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
}

@Directive({
	selector: '[brnComboboxChip]',
	exportAs: 'brnComboboxChip',
	host: {
		tabindex: '-1',
		'[attr.aria-disabled]': '_store.control.disabled() ? "true" : null',
		'[attr.aria-readonly]': '_store.control.readonly() ? "true" : null',
		'[attr.data-disabled]': '_store.control.disabled() ? "" : null',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnComboboxChip {
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _store = inject(BrnComboboxStore);
	private readonly _popover = inject(BrnPopover);

	public index(): number {
		return this._store.chips().indexOf(this.element);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.target !== this.element) return;
		const result = this._store.send({
			type: 'chip-key-pressed',
			press: {
				index: this.index(),
				count: this._store.chips().length,
				key: event.key,
				modifiers: brnComboboxModifiers(event),
				direction: brnTextDirectionOf(this.element),
				cause: event,
			},
		});
		brnComboboxKeyHandled(result, event);
		this._requested(result, event);
	}

	private _requested(result: BrnComboboxResult, cause: Event): void {
		const request = result.request;
		switch (request.kind) {
			case 'none': {
				return;
			}
			case 'open': {
				this._popover.send({ type: 'owner-open', reason: request.reason }, cause);
				return;
			}
			case 'close': {
				if (request.reason === 'item-press') this._popover.send({ type: 'item-press' }, cause);
				else this._popover.send({ type: 'owner-close', reason: request.reason }, cause);
				return;
			}
		}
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
