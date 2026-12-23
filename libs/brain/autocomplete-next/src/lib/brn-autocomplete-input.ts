import {
	DestroyRef,
	Directive,
	ElementRef,
	InjectionToken,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
	afterNextRender,
	booleanAttribute,
	computed,
	inject,
	input,
	untracked,
} from '@angular/core';
import {
	type BrnComboboxInputPlacement,
	type BrnComboboxItemRef,
	brnComboboxKeyHandled,
	brnComboboxKeyPress,
	brnComboboxListId,
	brnComboboxPressHighlighted,
} from '@spartan-ng/brain/combobox-next';
import { type BrnUnset, brnOptional, brnOptionalBoolean, brnTypedInput } from '@spartan-ng/brain/core';
import { brnMergeDescribedBy } from '@spartan-ng/brain/form-control-next';
import {
	BrnPopover,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BRN_AUTOCOMPLETE_OPTIONS } from './brn-autocomplete-options';
import { BrnAutocompleteStore } from './brn-autocomplete-store';
import { brnAutocompleteExpanded } from './model/brn-autocomplete-derived';
import type { BrnAutocompletePressResult } from './model/brn-autocomplete-model';

export const BRN_AUTOCOMPLETE_IN_POPUP = new InjectionToken<HTMLElement | null>('BrnAutocompleteInPopup');

@Directive({
	selector: 'input[brnAutocompleteInput]',
	exportAs: 'brnAutocompleteInput',
	host: {
		role: 'combobox',
		'[attr.autocomplete]': 'autocomplete()',
		'[attr.aria-autocomplete]': '_store.control.readonly() ? "none" : _options.mode()',
		'[id]': 'inputId()',
		'[value]': '_store.inputValue()',
		'[attr.name]': '_store.hiddenInputOwnsValue() ? null : _store.control.name()',
		'[attr.form]': '_store.control.form()',
		'[attr.aria-expanded]': '_expanded()',
		'[attr.aria-controls]': '_expanded() ? _listId() : null',
		'[attr.aria-activedescendant]': '_activeDescendant()',
		'[attr.aria-readonly]': '_store.control.readonly() ? "true" : null',
		'[attr.aria-labelledby]': '_store.control.labelId()',
		'[attr.aria-describedby]': '_describedBy()',
		'[attr.aria-invalid]': '_invalid() ? "true" : null',
		'[attr.data-popup-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-list-empty]': '_store.empty() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-readonly]': '_store.control.readonly() ? "" : null',
		'[attr.data-touched]': '_store.control.touched() ? "" : null',
		'[attr.data-dirty]': '_store.control.dirty() ? "" : null',
		'[attr.data-filled]': '_store.inputValue() === "" ? null : ""',
		'[attr.data-focused]': '_store.control.focused() ? "" : null',
		'[attr.data-invalid]': '_wrong() ? "" : null',
		'[attr.data-matches-spartan-invalid]': '_marked() ? "true" : null',
		'[attr.data-valid]': '_store.control.valid() === true ? "" : null',
		'[disabled]': '_disabled()',
		'[readOnly]': '_store.control.readonly()',
		'[required]': '_store.control.required()',
		'(input)': 'onInput($event)',
		'(compositionend)': 'onCompositionEnd($event)',
		'(keydown)': 'onKeyDown($event)',
		'(click)': 'onClick($event)',
		'(focus)': 'onFocus()',
		'(blur)': 'onBlur()',
	},
})
export class BrnAutocompleteInput implements OnChanges, OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly autocomplete = input<string>('off');
	public readonly ariaDescribedby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-describedby',
		transform: brnOptional,
	});
	public readonly ariaInvalid = input<boolean | undefined, unknown>(undefined, {
		alias: 'aria-invalid',
		transform: (value) => (value === '' ? undefined : brnOptionalBoolean(value)),
	});

	protected readonly _store = inject(BrnAutocompleteStore);
	protected readonly _options = inject(BRN_AUTOCOMPLETE_OPTIONS);
	protected readonly _popover = inject(BrnPopover);
	private readonly _popup = inject(BRN_AUTOCOMPLETE_IN_POPUP, { optional: true });
	private readonly _placement: BrnComboboxInputPlacement = this._popup === null ? 'beside-trigger' : 'in-popup';
	private readonly _element: HTMLInputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this._element,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'ignored',
	});

	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());
	protected readonly _describedBy = computed(() =>
		brnMergeDescribedBy(
			this.ariaDescribedby() ?? null,
			this._placement === 'beside-trigger' ? this._store.control.fieldDescribedBy() : null,
		),
	);
	protected readonly _wrong = computed(() => this._placement === 'beside-trigger' && this._store.control.invalid());
	protected readonly _invalid = computed(() => this.ariaInvalid() ?? (this._wrong() && !this._disabled()));
	protected readonly _marked = computed(() => this._wrong() || this.ariaInvalid() === true);
	public readonly inputId = computed(() => {
		const controlId = this._store.control.controlId();
		return this.id() ?? (this._placement === 'in-popup' ? `${controlId}-input` : controlId);
	});
	protected readonly _listId = computed(() => brnComboboxListId(this._popover.contentId()));
	protected readonly _expanded = computed(() => brnAutocompleteExpanded(this._store.state(), this._popover.isOpen()));
	protected readonly _focusedEarly = afterNextRender({
		read: () => {
			if (!untracked(this._disabled) && this._isActive()) this.onFocus();
		},
	});
	protected readonly _activeDescendant = computed(() => {
		if (!this._expanded()) return null;
		const highlighted = this._store.highlighted();
		return highlighted === null || highlighted.element.id === '' ? null : highlighted.element.id;
	});

	constructor() {
		if (this._popup === null) return;
		inject(DestroyRef).onDestroy(this._store.control.focusRegions.register(this._popup));
	}

	ngOnChanges(changes: SimpleChanges<BrnAutocompleteInput>): void {
		if (changes.disabled) this._store.send({ type: 'disabled-changed', disabled: untracked(this._disabled) });
	}

	ngOnInit(): void {
		this._store.send({ type: 'input-registered', placement: this._placement });
		this._cell.register(this._popover.owner(), toBrnTriggerId(this.inputId()));
	}

	ngOnDestroy(): void {
		this._cell.unregister();
		this._store.send({ type: 'input-removed' });
	}

	protected onInput(event: Event): void {
		const result = this._store.send({
			type: 'input-edited',
			value: this._element.value,
			typed: brnTypedInput(event),
			composing: event instanceof InputEvent && event.isComposing,
			cause: event,
		});
		this._requested(result, event);
	}

	protected onCompositionEnd(event: CompositionEvent): void {
		this._requested(this._store.send({ type: 'composition-ended', value: this._element.value, cause: event }), event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		const press = brnComboboxKeyPress(event, this._element);
		const result = this._store.send({ type: 'key-pressed', press, cause: event });
		brnComboboxKeyHandled(result, event);
		this._requested(result, event);
	}

	protected onFocus(): void {
		this._store.send({ type: 'input-focused' });
	}

	protected onBlur(): void {
		this._store.send({ type: 'input-blurred', to: this._isActive() ? 'window' : 'page' });
	}

	protected onClick(event: MouseEvent): void {
		this._requested(this._store.send({ type: 'input-pressed' }), event);
	}

	private _isActive(): boolean {
		const root = this._element.getRootNode();
		return (root instanceof Document || root instanceof ShadowRoot) && root.activeElement === this._element;
	}

	private _requested(result: BrnAutocompletePressResult<BrnComboboxItemRef, Event>, cause: Event): void {
		const request = result.request;
		switch (request.kind) {
			case 'none': {
				return;
			}
			case 'open': {
				this._popover.send({ type: 'owner-open', reason: request.reason, trigger: null }, cause);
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
					'BrnAutocompleteInput: an input event asked to close for an item press. ' +
						'Only item events press items, so the popover would hear a press that did not happen. ' +
						'Fix: return `item-press-close` only from `item-pressed` or `item-link-pressed`.',
				);
			}
		}
	}
}
