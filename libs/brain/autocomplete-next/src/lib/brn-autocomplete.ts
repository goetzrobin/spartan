import {
	Directive,
	Injector,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	ViewContainerRef,
	booleanAttribute,
	computed,
	contentChildren,
	forwardRef,
	inject,
	input,
	output,
	untracked,
} from '@angular/core';
import {
	BRN_COMBOBOX_CONTAINS,
	BrnComboboxAnchorRegistry,
	type BrnComboboxAutoHighlightInput,
	type BrnComboboxFilter,
	type BrnComboboxMatching,
	brnComboboxAutoHighlightInput,
	brnComboboxAutoHighlightOf,
} from '@spartan-ng/brain/combobox-next';
import { type BrnHighlightReason, brnBooleanOrTrue, brnOptionalBoolean } from '@spartan-ng/brain/core';
import { brnFilterContains } from '@spartan-ng/brain/core/pure';
import {
	BRN_FORM_CONTROL_GOVERNOR,
	BRN_FORM_CONTROL_OPTIONS,
	BrnFormControl,
	type BrnFormControlOptions,
} from '@spartan-ng/brain/form-control-next';
import {
	BRN_POPOVER_ANCHOR_SOURCE,
	BRN_POPOVER_MODAL,
	type BrnAnchor,
	BrnPopover,
	type BrnPopoverAnchorSource,
	provideBrnPopoverInstantRule,
} from '@spartan-ng/brain/popover-next';
import { brnSelectStringLabel } from '@spartan-ng/brain/select-next';
import { injectBrnAutocompleteConfig } from './brn-autocomplete-config';
import { BRN_AUTOCOMPLETE_IN_POPUP } from './brn-autocomplete-input';
import { BrnAutocompleteInputs } from './brn-autocomplete-inputs';
import { BRN_AUTOCOMPLETE_OPTIONS, type BrnAutocompleteOptions } from './brn-autocomplete-options';
import { BrnAutocompleteStore } from './brn-autocomplete-store';
import { BrnAutocompleteTrigger } from './brn-autocomplete-trigger';
import type { BrnAutocompleteMode } from './model/brn-autocomplete-model';

export type BrnAutocompleteItemToString = (value: never) => string;

export interface BrnAutocompleteHighlightDetails {
	readonly value: unknown;
	readonly index: number;
	readonly reason: BrnHighlightReason;
	readonly event: Event | null;
}

const MODES: readonly BrnAutocompleteMode[] = ['list', 'both', 'inline', 'none'];

export function brnAutocompleteModeOf(value: unknown): BrnAutocompleteMode {
	return MODES.find((mode) => mode === value) ?? 'list';
}

function matchingOf(
	filter: BrnComboboxFilter | null | undefined,
	itemToStringValue: BrnAutocompleteItemToString | undefined,
	locale: Intl.LocalesArgument | undefined,
): BrnComboboxMatching {
	if (filter === undefined && locale === undefined) return BRN_COMBOBOX_CONTAINS;
	if (filter === undefined) {
		return {
			kind: 'test',
			test: brnFilterContains(new Intl.Collator(locale, { usage: 'search', sensitivity: 'base' })),
		};
	}
	if (filter === null) return { kind: 'off' };
	const test = filter as (value: unknown, query: string, toString: (value: unknown) => string) => boolean;
	return {
		kind: 'value',
		test: (value, query) => test(value, query, (item) => brnSelectStringLabel(item, itemToStringValue)),
	};
}

function brnAutocompleteOptions(): BrnAutocompleteOptions {
	const autocomplete = inject(BrnAutocomplete);
	const config = injectBrnAutocompleteConfig();
	return {
		mode: autocomplete.mode,
		autoHighlight: () => brnComboboxAutoHighlightOf(autocomplete.autoHighlight()),
		highlightItemOnHover: autocomplete.highlightItemOnHover,
		keepHighlight: autocomplete.keepHighlight,
		loopFocus: autocomplete.loopFocus,
		skipDisabledItems: () => autocomplete.skipDisabledItems() ?? config.skipDisabledItems,
		jumpKeys: () => autocomplete.jumpKeys() ?? config.jumpKeys,
		openOnInputClick: autocomplete.openOnInputClick,
		submitOnItemClick: autocomplete.submitOnItemClick,
		limit: () => {
			const limit = autocomplete.limit();
			return limit === null || limit === undefined || limit < 0 ? null : limit;
		},
		matching: () => matchingOf(autocomplete.filter(), autocomplete.itemToStringValue(), autocomplete.locale()),
		itemToStringValue: autocomplete.itemToStringValue,
		trigger: () => untracked(autocomplete.triggers)[0]?.element ?? null,
		itemHighlighted: (value, index, reason, event) => {
			autocomplete.itemHighlighted.emit({ value, index, reason, event });
		},
	};
}

function brnAutocompleteControlOptions(): BrnFormControlOptions<string> {
	const injector = inject(Injector);
	const config = injectBrnAutocompleteConfig();
	return {
		idPrefix: 'brn-autocomplete-',
		equalProposal: computed(() => {
			const announces = injector.get(BrnAutocomplete).announceEqualValue() ?? config.announceEqualValue;
			return announces ? 'announced' : 'reported';
		}),
		empty: '',
		labelTarget: false,
		parse: (raw) => (raw === null || raw === undefined ? '' : String(raw)),
		equal: (a, b) => a === b,
	};
}

@Directive({
	selector: '[brnAutocomplete],brn-autocomplete',
	exportAs: 'brnAutocomplete',
	providers: [
		provideBrnPopoverInstantRule('press-popup'),
		{
			provide: BRN_FORM_CONTROL_OPTIONS,
			useFactory: brnAutocompleteControlOptions,
		},
		{ provide: BRN_AUTOCOMPLETE_OPTIONS, useFactory: brnAutocompleteOptions },
		BrnAutocompleteStore,
		BrnComboboxAnchorRegistry,
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useExisting: BrnAutocompleteStore },
		{ provide: BRN_POPOVER_MODAL, useValue: false },
		{ provide: BRN_AUTOCOMPLETE_IN_POPUP, useValue: null },
		{ provide: BRN_POPOVER_ANCHOR_SOURCE, useExisting: forwardRef(() => BrnAutocomplete) },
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
				'suspended: inline',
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
	host: { '[attr.id]': 'null' },
})
export class BrnAutocomplete implements OnChanges, OnInit, BrnPopoverAnchorSource {
	public readonly mode = input<BrnAutocompleteMode, unknown>('list', { transform: brnAutocompleteModeOf });
	public readonly autoHighlight = input<BrnComboboxAutoHighlightInput, unknown>(undefined, {
		transform: brnComboboxAutoHighlightInput,
	});
	public readonly highlightItemOnHover = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly keepHighlight = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly loopFocus = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly skipDisabledItems = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly jumpKeys = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly openOnInputClick = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly announceEqualValue = input<boolean | undefined, unknown>(undefined, {
		transform: brnOptionalBoolean,
	});
	public readonly submitOnItemClick = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly inline = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly limit = input<number | null | undefined>(undefined);
	public readonly filter = input<BrnComboboxFilter | null | undefined>(undefined);
	public readonly itemToStringValue = input<BrnAutocompleteItemToString | undefined>(undefined);
	public readonly locale = input<Intl.LocalesArgument | undefined>(undefined);

	public readonly triggers = contentChildren(BrnAutocompleteTrigger, { descendants: true });
	public readonly itemHighlighted = output<BrnAutocompleteHighlightDetails>();

	private readonly _popover = inject(BrnPopover);
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;
	private readonly _injector = inject(Injector);
	private readonly _container = inject(ViewContainerRef);

	ngOnChanges(changes: SimpleChanges<BrnAutocomplete>): void {
		const store = this._injector.get(BrnAutocompleteStore);
		if (changes.itemToStringValue?.firstChange === false) store.labelsChanged();
		const matching = changes.filter ?? changes.limit ?? changes.locale;
		if (matching?.firstChange === false) store.matchingChanged();
		if (changes.mode?.firstChange === false) store.modeChanged();
		if (changes.inline) store.inlineChanged(this.inline());
	}

	ngOnInit(): void {
		this._container.createComponent(BrnAutocompleteInputs, { injector: this._injector });
	}

	public positioningAnchor(): BrnAnchor | null {
		const store = this._injector.get(BrnAutocompleteStore);
		const inPopup = store.inputInsidePopup();
		const registered = this._injector.get(BrnComboboxAnchorRegistry).anchor(inPopup ? 'in-popup' : 'beside-trigger');
		return registered ?? (inPopup ? null : store.input());
	}
}
