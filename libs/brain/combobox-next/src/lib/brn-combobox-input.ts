import {
	Directive,
	ElementRef,
	InjectionToken,
	type OnDestroy,
	type OnInit,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { type BrnUnset, brnOptional, brnOptionalBoolean, brnTextDirectionOf } from '@spartan-ng/brain/core';
import { BRN_FIELD, type BrnFieldRef } from '@spartan-ng/brain/field-next';
import { brnLabelledBy, brnMergeDescribedBy } from '@spartan-ng/brain/form-control-next';
import {
	BrnPopover,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnComboboxChips } from './brn-combobox-chips';
import {
	type BrnComboboxTextField,
	brnComboboxKeyHandled,
	brnComboboxKeyPress,
	brnComboboxPressHighlighted,
} from './brn-combobox-keys';
import { brnComboboxHearAnswer } from './brn-combobox-open-answer';
import { BrnComboboxPartsRegistry } from './brn-combobox-parts-registry';
import type { BrnComboboxItemRef } from './brn-combobox-runner';
import { BrnComboboxStore } from './brn-combobox-store';
import type { BrnComboboxInputPlacement, BrnComboboxPressResult } from './model/brn-combobox-model';

export const BRN_COMBOBOX_IN_POPUP = new InjectionToken<true | null>('BrnComboboxInPopup');

export function brnComboboxListId(contentId: string): string {
	return `${contentId}-list`;
}

function typedInput(event: Event): boolean {
	if (!(event instanceof InputEvent)) return false;
	return event.inputType !== '' && event.inputType !== 'insertReplacementText';
}

function injectInputPlacement(): BrnComboboxInputPlacement {
	return inject(BRN_COMBOBOX_IN_POPUP, { optional: true }) === null ? 'beside-trigger' : 'in-popup';
}

function brnComboboxInputField(): BrnFieldRef | null {
	return injectInputPlacement() === 'in-popup' ? null : inject(BRN_FIELD, { optional: true, skipSelf: true });
}

@Directive({
	selector: 'input[brnComboboxInput],textarea[brnComboboxInput]',
	exportAs: 'brnComboboxInput',
	providers: [{ provide: BRN_FIELD, useFactory: brnComboboxInputField }],
	host: {
		role: 'combobox',
		autocomplete: 'off',
		'aria-haspopup': 'listbox',
		'[attr.role]': '_aria() ? "combobox" : null',
		'[attr.autocomplete]': '_plain ? "off" : null',
		'[attr.aria-haspopup]': '_aria() ? "listbox" : null',
		'[attr.aria-autocomplete]': '_aria() ? (_store.control.readonly() ? "none" : "list") : null',
		'[id]': 'inputId()',
		'[value]': '_store.inputValue()',
		'[attr.aria-expanded]': '_aria() ? _popover.isOpen() : null',
		'[attr.aria-controls]': '_popover.isOpen() ? _listId() : null',
		'[attr.aria-activedescendant]': '_activeDescendant()',
		'[attr.data-touched]': '_fieldState && _store.control.touched() ? "" : null',
		'[attr.data-dirty]': '_fieldState && _store.control.dirty() ? "" : null',
		'[attr.data-valid]': '_fieldState && _store.control.valid() === true ? "" : null',
		'[attr.data-invalid]': '_marked() ? "" : null',
		'[attr.data-matches-spartan-invalid]': '_marked() ? "true" : null',
		'[attr.data-filled]': '_fieldState && _store.filled() ? "" : null',
		'[attr.data-focused]': '_fieldState && _store.control.focused() ? "" : null',
		'[attr.aria-labelledby]': '_labelledBy()',
		'[attr.aria-describedby]': '_describedBy()',
		'[attr.aria-invalid]': '_invalid() ? "true" : null',
		'[attr.aria-readonly]': '_store.control.readonly() ? "true" : null',
		'[attr.aria-required]': '_store.control.required() ? "true" : null',
		'[attr.data-popup-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-popup-side]': '_store.popupSide()',
		'[attr.data-list-empty]': '_store.empty() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-readonly]': '_store.control.readonly() ? "" : null',
		'[disabled]': '_disabled()',
		'[readOnly]': '_store.control.readonly()',
		'(input)': 'onInput($event)',
		'(compositionend)': 'onCompositionEnd($event)',
		'(keydown)': 'onKeyDown($event)',
		'(click)': 'onClick($event)',
	},
})
export class BrnComboboxInput implements OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly ariaLabel = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-label',
		transform: brnOptional,
	});
	public readonly ariaLabelledby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-labelledby',
		transform: brnOptional,
	});
	public readonly ariaDescribedby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-describedby',
		transform: brnOptional,
	});

	public readonly ariaInvalid = input<boolean | undefined, unknown>(undefined, {
		alias: 'aria-invalid',
		transform: (value) => (value === '' ? undefined : brnOptionalBoolean(value)),
	});

	protected readonly _store = inject(BrnComboboxStore);
	protected readonly _popover = inject(BrnPopover);
	private readonly _chips = inject(BrnComboboxChips, { optional: true });
	private readonly _placement = injectInputPlacement();
	private readonly _element: BrnComboboxTextField = inject<ElementRef<BrnComboboxTextField>>(ElementRef).nativeElement;
	protected readonly _plain = this._element.tagName === 'INPUT';
	protected readonly _aria = computed(() => this._plain || this._popover.isOpen());
	protected readonly _fieldState = this._placement !== 'in-popup';
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this._element,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'ignored',
	});

	protected readonly _labelledBy = computed(() =>
		brnLabelledBy(this.ariaLabel() ?? null, this.ariaLabelledby() ?? null, this._store.control.labelId()),
	);
	protected readonly _describedBy = computed(() =>
		brnMergeDescribedBy(this.ariaDescribedby() ?? null, this._store.control.fieldDescribedBy()),
	);
	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());
	protected readonly _marked = computed(() => this._fieldState && this._store.control.invalid());
	protected readonly _invalid = computed(() => this.ariaInvalid() ?? (this._marked() && !this._disabled()));
	private readonly _ownId = computed(() => {
		const controlId = this._store.control.controlId();
		return this.id() ?? (this._placement === 'in-popup' ? `${controlId}-input` : controlId);
	});
	public readonly inputId = computed(() => this._cell.id() ?? this._ownId());
	private readonly _lists = inject(BrnComboboxPartsRegistry).lists;
	protected readonly _listId = computed(
		() => this._lists.latest()?.listId() ?? brnComboboxListId(this._popover.contentId()),
	);
	protected readonly _activeDescendant = computed(() => {
		if (!this._popover.isOpen()) return null;
		const highlighted = this._store.highlighted();
		return highlighted === null || highlighted.element.id === '' ? null : highlighted.element.id;
	});

	ngOnInit(): void {
		this._store.send({ type: 'input-registered', placement: this._placement });
		this._cell.register(this._popover.owner(), toBrnTriggerId(this._ownId()));
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	protected onInput(event: Event): void {
		const result = this._store.send({
			type: 'input-edited',
			value: this._element.value,
			typed: typedInput(event),
			composing: event instanceof InputEvent && event.isComposing,
			cause: event,
		});
		this._requested(result, event);
	}

	protected onCompositionEnd(event: Event): void {
		this._requested(this._store.send({ type: 'composition-ended', value: this._element.value, cause: event }), event);
	}

	protected onKeyDown(event: Event): void {
		if (!(event instanceof KeyboardEvent)) return;
		const press = brnComboboxKeyPress(event, this._element);
		const result = this._store.send({
			type: 'key-pressed',
			press,
			direction: brnTextDirectionOf(this._element),
			chips: this._chips === null ? { kind: 'outside' } : { kind: 'inside', count: this._store.chips().length },
			cause: event,
		});
		brnComboboxKeyHandled(result, event);
		this._requested(result, event);
	}

	protected onClick(event: Event): void {
		this._requested(this._store.send({ type: 'input-pressed', cause: event }), event);
	}

	private _requested(result: BrnComboboxPressResult<BrnComboboxItemRef, Event>, cause: Event): void {
		const request = result.request;
		switch (request.kind) {
			case 'none': {
				return;
			}
			case 'open': {
				const answer = this._popover.send({ type: 'owner-open', reason: request.reason, trigger: null }, cause);
				brnComboboxHearAnswer(this._store, answer);
				return;
			}
			case 'close': {
				if (request.reason === 'item-press') this._popover.send({ type: 'item-press' }, cause);
				else this._popover.send({ type: 'owner-close', reason: request.reason }, cause);
				return;
			}
			case 'press-highlighted': {
				brnComboboxPressHighlighted(result);
				return;
			}
			case 'item-press-close': {
				throw new RangeError(
					'BrnComboboxInput: an input event asked to close for an item press. ' +
						'Only item events press items, so the popover would hear a press that did not happen. ' +
						'Fix: return `item-press-close` only from `item-pressed` or `item-link-pressed`.',
				);
			}
		}
	}
}
