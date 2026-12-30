import {
	booleanAttribute,
	computed,
	contentChildren,
	Directive,
	inject,
	Injector,
	input,
	type OnChanges,
	type OnInit,
	output,
	type SimpleChanges,
	untracked,
	ViewContainerRef,
} from '@angular/core';
import {
	brnBooleanOrTrue,
	type BrnHighlightReason,
	brnOptional,
	brnOptionalBoolean,
	type BrnUnset,
} from '@spartan-ng/brain/core';
import {
	BRN_FORM_CONTROL_GOVERNOR,
	BRN_FORM_CONTROL_OPTIONS,
	BrnFormControl,
	type BrnFormControlOptions,
	brnMultipleStart,
} from '@spartan-ng/brain/form-control-next';
import { BRN_POPOVER_MODAL, BrnPopover, provideBrnPopoverInstantRule } from '@spartan-ng/brain/popover-next';
import { injectBrnSelectConfig } from './brn-select-config';
import { BRN_SELECT_FILTER } from './brn-select-filter-token';
import { BrnSelectGovernor } from './brn-select-governor';
import { BrnSelectInputs } from './brn-select-inputs';
import {
	type BrnSelectItemEquality,
	type BrnSelectItems,
	type BrnSelectItemToString,
	brnSelectSameValue,
	brnSelectSerializedFilled,
} from './brn-select-labels';
import { provideBrnSelectMembers } from './brn-select-members';
import { BRN_SELECT_OPTIONS, type BrnSelectOptions } from './brn-select-options';
import { BrnSelectStore, provideBrnSelectStore } from './brn-select-store';
import { BrnSelectTrigger } from './brn-select-trigger';
import type { BrnSelectItemsMounted } from './model/brn-select-model';

export interface BrnSelectHighlightDetails {
	readonly value: unknown;
	readonly index: number;
	readonly reason: BrnHighlightReason;
}

function brnSelectOptions(): BrnSelectOptions {
	const select = inject(BrnSelect);
	const config = injectBrnSelectConfig();
	return {
		itemsMounted: () => select.itemsMounted() ?? config.itemsMounted,
		autoComplete: select.autoComplete,
		hiddenInputFocusable: () => select.hiddenInputFocusable() ?? config.hiddenInputFocusable,
		multiple: select.multiple,
		highlightItemOnHover: select.highlightItemOnHover,
		alignItemWithTrigger: select.alignItemWithTrigger,
		isItemEqualToValue: select.isItemEqualToValue,
		itemToStringLabel: select.itemToStringLabel,
		itemToStringValue: select.itemToStringValue,
		items: select.items,
		itemHighlighted: (value, index, reason) => {
			select.itemHighlighted.emit({ value, index, reason });
		},
	};
}

function brnSelectControlOptions(): BrnFormControlOptions<unknown> {
	const options = inject(BRN_SELECT_OPTIONS);
	return {
		idPrefix: 'brn-select-',
		equalProposal: 'announced',
		empty: null,
		start: () => brnMultipleStart(options.multiple()),
		labelTarget: false,
		parse: (raw: unknown) => raw ?? null,
		equal: brnSelectSameValue,
		filled: (value: unknown) => brnSelectSerializedFilled(value, options.itemToStringValue()),
	};
}

@Directive({
	selector: '[brnSelect],brn-select',
	exportAs: 'brnSelect',
	providers: [
		provideBrnPopoverInstantRule('press-popup'),
		provideBrnSelectStore(brnSelectOptions),
		{ provide: BRN_FORM_CONTROL_OPTIONS, useFactory: brnSelectControlOptions },
		provideBrnSelectMembers(),
		BrnSelectGovernor,
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useExisting: BrnSelectGovernor },
		{ provide: BRN_POPOVER_MODAL, useFactory: () => injectBrnSelectConfig().modal },
		{ provide: BRN_SELECT_FILTER, useValue: null },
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
				'side',
				'align',
				'sideOffset',
				'alignOffset',
				'collisionPadding',
				'fallbackAxisSide',
				'modal',
				'keepMounted',
				'finalFocus',
				'anchor',
			],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
	host: { '[attr.id]': 'null' },
})
export class BrnSelect implements OnChanges, OnInit {
	public readonly id = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly autoComplete = input<string | undefined>(undefined);
	public readonly forceInvalid = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly hiddenInputFocusable = input<boolean | undefined, unknown>(undefined, {
		transform: brnOptionalBoolean,
	});
	public readonly multiple = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly highlightItemOnHover = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly alignItemWithTrigger = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly isItemEqualToValue = input<BrnSelectItemEquality | undefined>(undefined);
	public readonly itemToStringLabel = input<BrnSelectItemToString | undefined>(undefined);
	public readonly itemToStringValue = input<BrnSelectItemToString | undefined>(undefined);
	public readonly items = input<BrnSelectItems | undefined>(undefined);
	public readonly itemsMounted = input<BrnSelectItemsMounted | undefined>(undefined);

	public readonly itemHighlighted = output<BrnSelectHighlightDetails>();

	private readonly _popover = inject(BrnPopover);
	private readonly _triggers = contentChildren(BrnSelectTrigger, { descendants: true });
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;
	public readonly aligned = computed(() => this._injector.get(BrnSelectStore).aligned());
	private readonly _container = inject(ViewContainerRef);
	private readonly _injector = inject(Injector);

	ngOnChanges(changes: SimpleChanges<BrnSelect>): void {
		if (changes.id?.firstChange === false) for (const trigger of untracked(this._triggers)) trigger.renamed();
		if (changes.forceInvalid !== undefined) {
			this._injector.get(BrnSelectStore).control.forceInvalidChanged(this.forceInvalid());
		}
		if (changes.multiple !== undefined) this._injector.get(BrnSelectGovernor).modeChanged();
		if (changes.isItemEqualToValue?.firstChange === false) this._injector.get(BrnSelectStore).itemEqualityChanged();
		if (changes.itemsMounted?.firstChange === false) this._injector.get(BrnSelectStore).itemsMountedChanged();
	}

	ngOnInit(): void {
		this._injector.get(BrnSelectStore).created();
		this._container.createComponent(BrnSelectInputs, { injector: this._injector });
	}
}
