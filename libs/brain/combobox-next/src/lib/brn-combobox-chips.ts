import { DestroyRef, Directive, ElementRef, booleanAttribute, computed, inject, input } from '@angular/core';
import { brnDefaultButtonType, brnTextDirectionOf } from '@spartan-ng/brain/core';
import type { BrnFilterModality } from '@spartan-ng/brain/filter-next';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { brnComboboxInputAreaTarget, brnComboboxSendInputAreaPress } from './brn-combobox-input-press';
import { brnComboboxKeyHandled, brnComboboxModifiers } from './brn-combobox-keys';
import { brnComboboxHearAnswer } from './brn-combobox-open-answer';
import { BrnComboboxPartsRegistry } from './brn-combobox-parts-registry';
import { BrnComboboxStore } from './brn-combobox-store';
import type { BrnComboboxResult } from './model/brn-combobox-model';

@Directive({
	selector: '[brnComboboxChips]',
	exportAs: 'brnComboboxChips',
	host: {
		'[attr.role]': '_store.selectedValues().length > 0 ? "toolbar" : null',
		'[attr.data-matches-spartan-invalid]': '_store.control.invalid() ? "true" : null',
		'(mousedown)': 'onMouseDown($event)',
	},
})
export class BrnComboboxChips {
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _store = inject(BrnComboboxStore);
	private readonly _popover = inject(BrnPopover);

	protected onMouseDown(event: MouseEvent): void {
		if (!brnComboboxInputAreaTarget(event, this.element, null)) return;
		const request = brnComboboxSendInputAreaPress(this._store, event).request;
		if (request.kind !== 'open') return;
		const answer = this._popover.send({ type: 'owner-open', reason: request.reason, trigger: null }, event);
		brnComboboxHearAnswer(this._store, answer);
	}
}

@Directive({
	selector: '[brnComboboxChip]',
	exportAs: 'brnComboboxChip',
	host: {
		tabindex: '-1',
		'[attr.aria-disabled]': '_store.control.disabled() ? "true" : null',
		'[attr.data-disabled]': '_store.control.disabled() ? "" : null',
		'[attr.data-readonly]': '_store.control.readonly() ? "" : null',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnComboboxChip {
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _store = inject(BrnComboboxStore);
	private readonly _popover = inject(BrnPopover);

	constructor() {
		inject(DestroyRef).onDestroy(inject(BrnComboboxPartsRegistry).chips.register(this));
	}

	public index(): number {
		return this._store.chips().indexOf(this.element);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		const result = this._store.sendPlain({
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
		if (request.kind !== 'open') return;
		const answer = this._popover.send({ type: 'owner-open', reason: request.reason, trigger: null }, cause);
		brnComboboxHearAnswer(this._store, answer);
	}
}

export const BRN_COMBOBOX_CHIP_REMOVE_OUTSIDE_CHIP =
	'BrnComboboxChipRemove: it is not inside a brnComboboxChip. ' +
	'It removes the value of the chip around it. ' +
	'Fix: place the `button[brnComboboxChipRemove]` inside an element with `brnComboboxChip`.';

function brnComboboxChipAround(chip: BrnComboboxChip | null): BrnComboboxChip {
	if (chip === null) throw new Error(BRN_COMBOBOX_CHIP_REMOVE_OUTSIDE_CHIP);
	return chip;
}

@Directive({
	selector: 'button[brnComboboxChipRemove]',
	exportAs: 'brnComboboxChipRemove',
	host: {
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
	private readonly _chip = brnComboboxChipAround(inject(BrnComboboxChip, { optional: true }));
	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());

	constructor() {
		brnDefaultButtonType();
	}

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
		const result = this._store.sendPlain({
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
