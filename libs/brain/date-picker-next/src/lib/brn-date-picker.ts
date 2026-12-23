import {
	booleanAttribute,
	computed,
	Directive,
	inject,
	Injector,
	input,
	type OnChanges,
	type SimpleChanges,
} from '@angular/core';
import {
	type BrnCalendarDateDisabled,
	type BrnCalendarDateHidden,
	brnCalendarOptionalNumber,
	brnCalendarSameOrInvalid,
	brnCalendarValidValue,
	type BrnCalendarValue,
	brnCalendarValueFilled,
	brnCalendarValueFrom,
	brnCalendarValuesMatch,
} from '@spartan-ng/brain/calendar-next';
import { brnOptional, brnOptionalBoolean, type BrnUnset } from '@spartan-ng/brain/core';
import { injectDateAdapter } from '@spartan-ng/brain/date-time';
import {
	BRN_FORM_CONTROL_GOVERNOR,
	BRN_FORM_CONTROL_OPTIONS,
	BrnFormControl,
	type BrnFormControlOptions,
	brnMultipleStart,
} from '@spartan-ng/brain/form-control-next';
import { BRN_POPOVER_ANCHOR_SOURCE, BrnPopover, provideBrnPopoverInstantRule } from '@spartan-ng/brain/popover-next';
import { type BrnDatePickerFormat, type BrnDatePickerParse, injectBrnDatePickerConfig } from './brn-date-picker-config';
import { provideBrnDatePickerMembers } from './brn-date-picker-members';
import type { BrnDatePickerOptions } from './brn-date-picker-options';
import {
	type BrnDatePickerMode,
	brnDatePickerSeparatorOf,
	type BrnDatePickerSeparators,
} from './brn-date-picker-selection';
import { BrnDatePickerStore, provideBrnDatePickerStore } from './brn-date-picker-store';

function brnDatePickerControlOptions<D>(): BrnFormControlOptions<BrnCalendarValue<D>> {
	const dates = injectDateAdapter<D>();
	const injector = inject(Injector);
	const same = brnCalendarSameOrInvalid<D>(dates, (one, other) => dates.isEqual(one, other));
	return {
		idPrefix: 'brn-date-picker-',
		equalProposal: 'refused',
		empty: null,
		start: () => brnMultipleStart(injector.get(BrnDatePicker).mode() === 'multiple'),
		labelTarget: false,
		filled: (value) => brnCalendarValueFilled(brnCalendarValidValue(dates, value)),
		parse: (raw) => brnCalendarValueFrom<D>(raw),
		parseInput: (raw) => (raw === undefined ? undefined : brnCalendarValueFrom<D>(raw)),
		equal: (a, b) => brnCalendarValuesMatch(same, a, b),
	};
}

function brnDatePickerOptions<D>(): BrnDatePickerOptions<D> {
	const picker = inject<BrnDatePicker<D>>(BrnDatePicker);
	const separator = (separators: BrnDatePickerSeparators): string =>
		brnDatePickerSeparatorOf(picker.mode(), separators);
	return {
		timeZone: picker.timeZone,
		mode: picker.mode,
		minSelected: picker.minSelected,
		maxSelected: picker.maxSelected,
		excludeDisabled: picker.excludeDisabled,
		displaySeparator: () => picker.displaySeparator() ?? separator(picker.config.displaySeparator),
		editSeparator: () => picker.editSeparator() ?? separator(picker.config.editSeparator),
		closeOnSelect: picker.closesOnSelect,
		openOnClick: picker.opensOnClick,
		outOfRange: () => picker.config.outOfRange,
		displayFormat: () => picker.displayFormat() ?? picker.config.displayFormat,
		editFormat: () => picker.editFormat() ?? picker.config.editFormat,
		parse: () => picker.parse() ?? picker.config.parse,
		min: picker.min,
		max: picker.max,
		startMonth: picker.startMonth,
		endMonth: picker.endMonth,
		dateDisabled: picker.dateDisabled,
		dateHidden: picker.dateHidden,
	};
}

@Directive({
	selector: '[brnDatePicker],brn-date-picker',
	exportAs: 'brnDatePicker',
	providers: [
		provideBrnPopoverInstantRule('press-popup'),
		{
			provide: BRN_FORM_CONTROL_OPTIONS,
			useFactory: brnDatePickerControlOptions,
		},
		provideBrnDatePickerStore(brnDatePickerOptions),
		provideBrnDatePickerMembers(),
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useExisting: BrnDatePickerStore },
		{ provide: BRN_POPOVER_ANCHOR_SOURCE, useExisting: BrnDatePickerStore },
	],
	hostDirectives: [
		{
			directive: BrnFormControl,
			inputs: ['value', 'defaultValue', 'disabled', 'readonly: readOnly', 'required', 'id', 'name', 'form'],
			outputs: ['valueChange', 'valueChangeDetails', 'touched'],
		},
		{
			directive: BrnPopover,
			inputs: ['open', 'defaultOpen', 'side', 'align', 'sideOffset', 'alignOffset', 'collisionPadding', 'keepMounted'],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
	host: {
		'[attr.id]': 'null',
		'[attr.name]': 'null',
	},
})
export class BrnDatePicker<D> implements OnChanges {
	public readonly config = injectBrnDatePickerConfig<D>();

	public readonly timeZone = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly mode = input<BrnDatePickerMode, BrnUnset<BrnDatePickerMode>>('single', {
		transform: (mode) => mode ?? 'single',
	});
	public readonly minSelected = input<number | undefined, unknown>(undefined, { transform: brnCalendarOptionalNumber });
	public readonly maxSelected = input<number | undefined, unknown>(undefined, { transform: brnCalendarOptionalNumber });
	public readonly excludeDisabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly displaySeparator = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly editSeparator = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly closeOnSelect = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly openOnClick = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly displayFormat = input<BrnDatePickerFormat<D> | undefined, BrnUnset<BrnDatePickerFormat<D>>>(
		undefined,
		{ transform: brnOptional },
	);
	public readonly editFormat = input<BrnDatePickerFormat<D> | undefined, BrnUnset<BrnDatePickerFormat<D>>>(undefined, {
		transform: brnOptional,
	});
	public readonly parse = input<BrnDatePickerParse<D> | undefined, BrnUnset<BrnDatePickerParse<D>>>(undefined, {
		transform: brnOptional,
	});
	public readonly min = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly max = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly startMonth = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly endMonth = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly dateDisabled = input<BrnCalendarDateDisabled<D> | undefined, BrnUnset<BrnCalendarDateDisabled<D>>>(
		undefined,
		{ transform: brnOptional },
	);
	public readonly dateHidden = input<BrnCalendarDateHidden<D> | undefined, BrnUnset<BrnCalendarDateHidden<D>>>(
		undefined,
		{ transform: brnOptional },
	);

	private readonly _injector = inject(Injector);
	private readonly _popover = inject(BrnPopover);
	private readonly _control = inject<BrnFormControl<BrnCalendarValue<D>>>(BrnFormControl);
	public readonly closesOnSelect = computed(() => this.closeOnSelect() ?? this.config.closeOnSelect);
	public readonly opensOnClick = computed(() => this.openOnClick() ?? this.config.openOnClick);
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;
	public readonly value = this._control.value;
	public readonly dates = computed(() => this._injector.get<BrnDatePickerStore<D>>(BrnDatePickerStore).values.dates());

	ngOnChanges(changes: SimpleChanges<BrnDatePicker<D>>): void {
		if (changes.mode !== undefined && !changes.mode.firstChange) this._control.startChanged();
		if (changes.timeZone !== undefined && !changes.timeZone.firstChange) {
			this._injector.get<BrnDatePickerStore<D>>(BrnDatePickerStore).zoneChanged(changes.timeZone.previousValue);
		}
	}
}
