import {
	Directive,
	Injector,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	ViewContainerRef,
	booleanAttribute,
	forwardRef,
	inject,
	input,
	output,
	untracked,
} from '@angular/core';
import { type BrnHighlightReason, brnOptionalBoolean } from '@spartan-ng/brain/core';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_GOVERNOR,
	BRN_FORM_CONTROL_OPTIONS,
	BrnFormControl,
} from '@spartan-ng/brain/form-control-next';
import {
	BRN_POPOVER_ANCHOR_SOURCE,
	BRN_POPOVER_MODAL,
	type BrnAnchor,
	BrnPopover,
	type BrnPopoverAnchorSource,
	provideBrnPopoverInstantRule,
} from '@spartan-ng/brain/popover-next';
import {
	type BrnSelectItemEquality,
	type BrnSelectItemToString,
	brnSelectFilled,
	brnSelectSameValue,
	brnSelectStringLabel,
} from '@spartan-ng/brain/select-next';
import { BrnComboboxAnchorRegistry } from './brn-combobox-anchor-registry';
import { injectBrnComboboxConfig } from './brn-combobox-config';
import { BRN_COMBOBOX_IN_POPUP } from './brn-combobox-input';
import { BrnComboboxInputs } from './brn-combobox-inputs';
import { BRN_COMBOBOX_CONTAINS, type BrnComboboxFilter, type BrnComboboxMatching } from './brn-combobox-matching';
import { provideBrnComboboxMembers } from './brn-combobox-members';
import {
	type BrnComboboxInputValueChangeDetails,
	type BrnComboboxOptions,
	brnComboboxEqualityOf,
} from './brn-combobox-options';
import { BrnComboboxPartsRegistry } from './brn-combobox-parts-registry';
import { brnComboboxScrollerOf } from './brn-combobox-scroller';
import { BrnComboboxStore, provideBrnComboboxStore } from './brn-combobox-store';
import {
	type BrnComboboxItems,
	brnComboboxIsItems,
	brnComboboxPlainItems,
	brnComboboxSourceOf,
} from './model/brn-combobox-items';
import type { BrnComboboxAutoHighlight } from './model/brn-combobox-model';

export type BrnComboboxAutoHighlightInput = boolean | 'always' | null | undefined;

export interface BrnComboboxHighlightDetails {
	readonly value: unknown;
	readonly index: number;
	readonly reason: BrnHighlightReason;
}

export type BrnComboboxItemsInput = BrnComboboxItems<unknown, unknown> | readonly unknown[] | null | undefined;

export const BRN_COMBOBOX_ITEMS_NOT_A_COLLECTION =
	'BrnCombobox: [items] is not a collection. ' +
	'It takes an array of items, an array of groups with an `items` array, or the result of `brnComboboxItems`. ' +
	'Fix: pass an array, or build the collection with `brnComboboxItems(data, { getValue, getLabel })`.';

function brnComboboxItemsOf(items: BrnComboboxItemsInput): BrnComboboxItems<unknown, unknown> | null {
	if (Array.isArray(items)) return brnComboboxPlainItems(items);
	return brnComboboxIsItems(items) ? items : null;
}

function brnComboboxCheckItems(items: BrnComboboxItemsInput): void {
	if (items === null || items === undefined || Array.isArray(items) || brnComboboxIsItems(items)) return;
	throw new Error(BRN_COMBOBOX_ITEMS_NOT_A_COLLECTION);
}

export function brnComboboxAutoHighlightInput(value: unknown): BrnComboboxAutoHighlightInput {
	if (value === 'always' || value === null || value === undefined) return value;
	return booleanAttribute(value);
}

export function brnComboboxAutoHighlightOf(value: BrnComboboxAutoHighlightInput): BrnComboboxAutoHighlight {
	if (value === 'always') return 'always';
	return value === true ? 'when-filtered' : 'off';
}

function matchingOf(
	filter: BrnComboboxFilter | null | undefined,
	itemToStringLabel: BrnSelectItemToString | undefined,
	items: BrnComboboxItems<unknown, unknown> | null,
	equal: (item: unknown, value: unknown) => boolean,
): BrnComboboxMatching {
	if (filter === undefined) return BRN_COMBOBOX_CONTAINS;
	if (filter === null) return { kind: 'off' };
	const test = filter as (value: unknown, query: string, toString: (value: unknown) => string) => boolean;
	const accessors = items?.accessors ?? null;
	if (items === null || accessors === null) {
		return {
			kind: 'value',
			test: (value, query) => test(value, query, (item) => brnSelectStringLabel(item, itemToStringLabel)),
		};
	}
	const ownLabel = (item: unknown) => brnSelectStringLabel(item, itemToStringLabel);
	const selected = (value: unknown) => {
		const source = brnComboboxSourceOf(items, value, equal);
		return source.found ? accessors.getLabel(source.item) : ownLabel(value);
	};
	const itemLabel = Object.assign((item: unknown) => accessors.getLabel(item), { selected });
	const valueLabel = Object.assign((value: unknown) => ownLabel(value), { selected });
	return {
		kind: 'value',
		test: (value, query) => {
			const source = brnComboboxSourceOf(items, value, equal);
			return source.found ? test(source.item, query, itemLabel) : test(value, query, valueLabel);
		},
	};
}

function brnComboboxOptions(): BrnComboboxOptions {
	const combobox = inject(BrnCombobox);
	const parts = inject(BrnComboboxPartsRegistry);
	const popover = inject(BrnPopover);
	const config = injectBrnComboboxConfig();
	const filter = (): BrnComboboxFilter | null | undefined => {
		const own = combobox.filter();
		return own === undefined ? config.filter : own;
	};
	const isItemEqualToValue = (): BrnSelectItemEquality | undefined =>
		combobox.isItemEqualToValue() ?? config.isItemEqualToValue;
	return {
		multiple: combobox.multiple,
		inputValue: combobox.inputValue,
		defaultInputValue: combobox.defaultInputValue,
		autoHighlight: () => brnComboboxAutoHighlightOf(combobox.autoHighlight() ?? config.autoHighlight),
		highlightItemOnHover: () => combobox.highlightItemOnHover() ?? config.highlightItemOnHover,
		keepHighlight: () => combobox.keepHighlight() ?? config.keepHighlight,
		loopFocus: () => combobox.loopFocus() ?? config.loopFocus,
		skipDisabledItems: () => combobox.skipDisabledItems() ?? config.skipDisabledItems,
		jumpKeys: () => combobox.jumpKeys() ?? config.jumpKeys,
		openOnInputClick: () => combobox.openOnInputClick() ?? config.openOnInputClick,
		limit: () => {
			const limit = combobox.limit();
			return limit === null || limit === undefined || limit < 0 ? null : limit;
		},
		matching: () =>
			matchingOf(
				filter(),
				combobox.itemToStringLabel(),
				brnComboboxItemsOf(combobox.items()),
				brnComboboxEqualityOf(isItemEqualToValue()),
			),
		isItemEqualToValue,
		itemToStringLabel: combobox.itemToStringLabel,
		itemToStringValue: combobox.itemToStringValue,
		autoComplete: combobox.autoComplete,
		hiddenInputFocusable: () => combobox.hiddenInputFocusable() ?? config.hiddenInputFocusable,
		chips: () => parts.chips.inPageOrder().map((chip) => chip.element),
		items: () => brnComboboxItemsOf(combobox.items()),
		trigger: () => parts.triggers.inPageOrder()[0]?.element ?? null,
		scroller: () => brnComboboxScrollerOf(untracked(parts.lists.latest)?.element ?? null, popover.parts.content()),
		renameTriggers: () => {
			for (const trigger of parts.triggers.inPageOrder()) trigger.renamed();
		},
		inputValueProposed: (details) => {
			combobox.inputValueChange.emit(details.value);
			combobox.inputValueChangeDetails.emit(details);
		},
		itemHighlighted: (value, index, reason) => {
			combobox.itemHighlighted.emit({ value, index, reason });
		},
	};
}

@Directive({
	selector: '[brnCombobox],brn-combobox',
	exportAs: 'brnCombobox',
	providers: [
		provideBrnPopoverInstantRule('press-popup'),
		{
			provide: BRN_FORM_CONTROL_OPTIONS,
			useValue: {
				idPrefix: 'brn-combobox-',
				equalProposal: 'announced',
				empty: null,
				labelTarget: false,
				parse: (raw: unknown) => raw ?? null,
				equal: brnSelectSameValue,
				filled: brnSelectFilled,
			},
		},
		provideBrnComboboxStore(brnComboboxOptions),
		BrnComboboxAnchorRegistry,
		BrnComboboxPartsRegistry,
		provideBrnComboboxMembers(),
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useExisting: BrnComboboxStore },
		{ provide: BRN_POPOVER_MODAL, useValue: false },
		{ provide: BRN_COMBOBOX_IN_POPUP, useValue: null },
		{ provide: BRN_POPOVER_ANCHOR_SOURCE, useExisting: forwardRef(() => BrnCombobox) },
	],
	hostDirectives: [
		{
			directive: BrnFormControl,
			inputs: ['value', 'defaultValue', 'disabled', 'readonly: readOnly', 'required', 'id', 'name', 'form'],
			outputs: ['valueChange', 'valueChangeDetails', 'touched'],
		},
		{
			directive: BrnPopover,
			inputs: [
				'open',
				'defaultOpen',
				'anchor',
				'side',
				'align',
				'sideOffset',
				'alignOffset',
				'collisionPadding',
				'keepMounted',
			],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
	host: {
		'[attr.id]': 'null',
		'[attr.data-disabled]': '_control.disabled() ? "" : null',
	},
})
export class BrnCombobox implements OnChanges, OnInit, BrnPopoverAnchorSource {
	public readonly autoComplete = input<string | undefined>(undefined);
	public readonly hiddenInputFocusable = input<boolean | undefined, unknown>(undefined, {
		transform: brnOptionalBoolean,
	});
	public readonly forceInvalid = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly multiple = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly inputValue = input<string | undefined>(undefined);
	public readonly defaultInputValue = input<string | undefined>(undefined);
	public readonly autoHighlight = input<BrnComboboxAutoHighlightInput, unknown>(undefined, {
		transform: brnComboboxAutoHighlightInput,
	});
	public readonly highlightItemOnHover = input<boolean | undefined, unknown>(undefined, {
		transform: brnOptionalBoolean,
	});
	public readonly keepHighlight = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly loopFocus = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly skipDisabledItems = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly jumpKeys = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly openOnInputClick = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly limit = input<number | null | undefined>(undefined);
	public readonly filter = input<BrnComboboxFilter | null | undefined>(undefined);
	public readonly isItemEqualToValue = input<BrnSelectItemEquality | undefined>(undefined);
	public readonly itemToStringLabel = input<BrnSelectItemToString | undefined>(undefined);
	public readonly itemToStringValue = input<BrnSelectItemToString | undefined>(undefined);
	public readonly items = input<BrnComboboxItemsInput>(undefined);

	public readonly inputValueChange = output<string>();
	public readonly inputValueChangeDetails = output<BrnComboboxInputValueChangeDetails>();
	public readonly itemHighlighted = output<BrnComboboxHighlightDetails>();

	private readonly _popover = inject(BrnPopover);
	protected readonly _control = inject(BRN_FORM_CONTROL);
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;
	private readonly _container = inject(ViewContainerRef);
	private readonly _injector = inject(Injector);

	ngOnChanges(changes: SimpleChanges<BrnCombobox>): void {
		if (changes.items !== undefined) brnComboboxCheckItems(this.items());
		if (changes.forceInvalid !== undefined) this._control.forceInvalidChanged(this.forceInvalid());
		if (changes.multiple !== undefined) this._injector.get(BrnComboboxStore).modeChanged();
		const inputValue = this.inputValue();
		if (changes.inputValue?.firstChange === false && inputValue !== undefined) {
			this._injector.get(BrnComboboxStore).inputValueInputChanged(inputValue);
		}
		const matching = changes.filter ?? changes.limit;
		if (matching?.firstChange === false) this._injector.get(BrnComboboxStore).matchingChanged();
		if (changes.items?.firstChange === false) this._injector.get(BrnComboboxStore).collectionChanged();
		if (changes.itemToStringLabel?.firstChange === false) this._injector.get(BrnComboboxStore).labelsChanged();
	}

	ngOnInit(): void {
		this._container.createComponent(BrnComboboxInputs, { injector: this._injector });
		const given = this.inputValue() ?? this.defaultInputValue();
		if (given !== undefined) this._injector.get(BrnComboboxStore).inputValueSeeded(given);
	}

	public positioningAnchor(): BrnAnchor | null {
		const store = this._injector.get(BrnComboboxStore);
		const inPopup = store.inputInsidePopup();
		const registered = this._injector.get(BrnComboboxAnchorRegistry).anchor(inPopup ? 'in-popup' : 'beside-trigger');
		return this._popover.anchor() ?? registered ?? (inPopup ? null : store.input());
	}
}
