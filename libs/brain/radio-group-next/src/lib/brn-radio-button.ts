import { computed, DestroyRef, Directive, inject, type OnInit, untracked } from '@angular/core';
import { BRN_COMPOSITE_ROOT, BrnCompositeItem, brnCompositeTabIndex } from '@spartan-ng/brain/composite-next';
import { brnDefaultButtonType, BrnIds } from '@spartan-ng/brain/core';
import { BRN_LABELABLE } from '@spartan-ng/brain/field-next';
import { brnRadioIsArrowKey } from './brn-radio-group-dom';
import { BRN_RADIO_GROUP, type BrnRadioButtonRef, type BrnRadioRef, injectBrnRadio } from './brn-radio-group-token';
import { BrnRadioPart } from './brn-radio-part';
import { BrnRadioProgram } from './brn-radio-program';
import type { BrnRadioFacts } from './model/brn-radio-group-model';
import { brnRadioTabIndex } from './model/brn-radio-views';

const SOURCE_PREFIX = 'brn-radio-button';

@Directive({
	selector: 'button[brnRadioButton]',
	exportAs: 'brnRadioButton',
	hostDirectives: [BrnCompositeItem, BrnRadioPart],
	host: {
		role: 'radio',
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
export class BrnRadioButton implements BrnRadioButtonRef, OnInit {
	protected readonly _radio = injectBrnRadio('BrnRadioButton');
	private readonly _group = inject(BRN_RADIO_GROUP, { optional: true });
	private readonly _composite = inject(BRN_COMPOSITE_ROOT, { optional: true });
	private readonly _item = inject(BrnCompositeItem, { self: true });
	private readonly _program = inject(BrnRadioProgram);
	private readonly _labelable = inject(BRN_LABELABLE, { optional: true });
	private readonly _source = inject(BrnIds).next(SOURCE_PREFIX);

	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._program.send({ type: 'button-detached', button: this });
		this._labelable?.send({ type: 'control-id-unregistered', source: this._source });
	});

	protected readonly _tabIndex = computed(() => {
		const composite = this._group === null ? null : this._composite;
		return brnRadioTabIndex(
			this._radio.tabIndex() ?? null,
			composite === null ? null : brnCompositeTabIndex(this._item.index(), composite.currentIndex(), composite.inert()),
			this._radio.disabled(),
		);
	});

	constructor() {
		brnDefaultButtonType();
	}

	ngOnInit(): void {
		this._program.send({ type: 'button-attached', button: this });
		this.idChanged();
	}

	public sync(checked: boolean, disabled: boolean): void {
		this._item.changeInputs({ active: checked, disabled });
	}

	public idChanged(): void {
		const [source, id] = [this._source, untracked(this._radio.buttonId)];
		if (this._group === null) this._labelable?.send({ type: 'control-id-registered', source, id });
		else this._labelable?.send({ type: 'grouped-control-id-registered', source, id, role: 'governed' });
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
}
