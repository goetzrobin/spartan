import { computed, Directive, inject, input, type OnChanges, type SimpleChanges } from '@angular/core';
import { BRN_COMPOSITE_ROOT, BrnCompositeItem, brnCompositeTabIndex } from '@spartan-ng/brain/composite-next';
import { brnRadioIsArrowKey } from './brn-radio-group-dom';
import { BRN_RADIO_GROUP, type BrnRadioRef, injectBrnRadio } from './brn-radio-group-token';
import { BrnRadioPart } from './brn-radio-part';
import { BrnRadioProgram } from './brn-radio-program';
import type { BrnRadioFacts } from './model/brn-radio-group-model';
import { brnRadioTabIndex } from './model/brn-radio-views';

@Directive({
	selector: 'button[brnRadioButton]',
	exportAs: 'brnRadioButton',
	hostDirectives: [BrnCompositeItem, BrnRadioPart],
	host: {
		role: 'radio',
		type: 'button',
		'[id]': '_radio.buttonId()',
		'[disabled]': '_radio.disabled()',
		'[attr.tabindex]': '_tabIndex()',
		'[attr.aria-checked]': '_radio.checked()',
		'[attr.aria-disabled]': '_radio.disabled() ? "true" : null',
		'[attr.aria-label]': '_radio.ariaLabel()',
		'[attr.aria-labelledby]': '_radio.ariaLabelledby()',
		'[attr.aria-describedby]': '_radio.describedBy()',
		'[attr.aria-invalid]': '_radio.marks().spartanInvalid',
		'(click)': '_clicked($event)',
		'(focus)': '_focused($event)',
		'(keydown)': '_keyPressed($event)',
		'(keyup)': '_keyReleased($event)',
		'(keydown.enter)': '$event.preventDefault()',
	},
})
export class BrnRadioButton implements OnChanges {
	protected readonly _radio = injectBrnRadio('BrnRadioButton');
	private readonly _group = inject(BRN_RADIO_GROUP, { optional: true });
	private readonly _composite = inject(BRN_COMPOSITE_ROOT, { optional: true });
	private readonly _item = inject(BrnCompositeItem, { self: true });
	private readonly _program = inject(BrnRadioProgram);

	public readonly checked = input.required<boolean>();
	public readonly disabled = input.required<boolean>();

	protected readonly _tabIndex = computed(() => {
		const composite = this._group === null ? null : this._composite;
		return brnRadioTabIndex(
			this._radio.tabIndex(),
			composite === null ? null : brnCompositeTabIndex(this._item.index(), composite.currentIndex(), composite.inert()),
			this._radio.disabled(),
		);
	});

	ngOnChanges(changes: SimpleChanges<BrnRadioButton>): void {
		if (changes.checked !== undefined) this._checkedChanged(changes.checked.firstChange);
		if (changes.disabled !== undefined) this._disabledChanged(changes.disabled.firstChange);
	}

	protected _clicked(event: MouseEvent): void {
		this._group?.send({ type: 'radio-pressed', facts: this._facts(), cause: event });
	}

	protected _focused(event: FocusEvent): void {
		this._group?.send({ type: 'radio-focused', facts: this._facts(), cause: event });
	}

	protected _keyPressed(event: KeyboardEvent): void {
		if (brnRadioIsArrowKey(event)) this._group?.send({ type: 'arrow-key-pressed' });
	}

	protected _keyReleased(event: KeyboardEvent): void {
		if (brnRadioIsArrowKey(event)) this._group?.send({ type: 'arrow-key-released' });
	}

	private _facts(): BrnRadioFacts<BrnRadioRef, unknown> {
		return { radio: this._radio, value: this._radio.value(), blocked: this._radio.blocked() };
	}

	private _checkedChanged(first: boolean): void {
		this._item.changeInputs({ active: this.checked() });
		this._program.send({ type: first ? 'checked-initialised' : 'checked-input-changed', checked: this.checked() });
	}

	private _disabledChanged(first: boolean): void {
		this._item.changeInputs({ disabled: this.disabled() });
		if (first) return;
		this._program.send({ type: 'disabled-input-changed' });
		if (this.disabled()) this._group?.send({ type: 'radio-disabled', radio: this._radio });
	}
}
