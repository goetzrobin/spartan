import {
	afterNextRender,
	computed,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	Injector,
	input,
	type OnChanges,
	output,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import {
	BRN_TEXT_DIRECTION,
	type BrnDecision,
	BrnIds,
	brnOptional,
	brnOptionalBoolean,
	brnProgram,
	type BrnTextDirection,
	brnTextDirectionOf,
	type BrnUnset,
} from '@spartan-ng/brain/core';
import { injectDateAdapter } from '@spartan-ng/brain/date-time';
import {
	BRN_FORM_CONTROL_OPTIONS,
	BrnFormControl,
	type BrnFormControlOptions,
} from '@spartan-ng/brain/form-control-next';
import {
	brnCalendarOptionalFirstWeek,
	brnCalendarOptionalNumber,
	injectBrnCalendarSettings,
} from './brn-calendar-config';
import { brnRunCalendarCommand } from './brn-calendar-runner';
import { BRN_CALENDAR, brnCalendarHoldsDay, type BrnCalendarRef } from './brn-calendar-token';
import { type BrnCalendarDates, brnCalendarDayKey } from './model/brn-calendar-dates';
import {
	BRN_CALENDAR_INITIAL,
	type BrnCalendarCommand,
	type BrnCalendarContext,
	type BrnCalendarEvent,
	type BrnCalendarState,
} from './model/brn-calendar-model';
import { brnCalendarPlace } from './model/brn-calendar-place';
import {
	type BrnCalendarMode,
	brnCalendarSelectionOf,
	brnCalendarSubmission,
	type BrnCalendarValue,
	brnCalendarValueFilled,
	brnCalendarValuesEqual,
} from './model/brn-calendar-selection';
import { nextBrnCalendarState } from './model/brn-calendar-steps';
import { brnCalendarViewCells, brnCalendarViewOf, brnCalendarViewYears } from './model/brn-calendar-view-cells';
import { brnCalendarNavigationBlocked } from './model/brn-calendar-view-steps';
import {
	type BrnCalendarDayMarks,
	brnCalendarDayMarks,
	brnCalendarMonths,
	brnCalendarNavigationLocked,
	brnCalendarShownDay,
} from './model/brn-calendar-views';
import { type BrnCalendarFirstWeekContainsDate, brnCalendarWeekNumber } from './model/brn-calendar-week-number';

export type BrnCalendarDateDisabled<D> = (date: D) => boolean;

const NEVER_DISABLED = (): boolean => false;

export function brnCalendarControlOptions<D>(dates: BrnCalendarDates<D>): BrnFormControlOptions<BrnCalendarValue<D>> {
	return {
		idPrefix: 'brn-calendar-',
		empty: null,
		filled: brnCalendarValueFilled,
		parse: (raw) => (raw ?? null) as BrnCalendarValue<D>,
		parseInput: (raw) => (raw === undefined ? undefined : ((raw ?? null) as BrnCalendarValue<D>)),
		equal: (a, b) => brnCalendarValuesEqual(dates, a, b),
	};
}

@Directive({
	selector: '[brnCalendarRoot]',
	exportAs: 'brnCalendarRoot',
	providers: [
		{ provide: BRN_FORM_CONTROL_OPTIONS, useFactory: () => brnCalendarControlOptions(injectDateAdapter()) },
		{ provide: BRN_CALENDAR, useExisting: forwardRef(() => BrnCalendarRoot) },
	],
	hostDirectives: [
		{
			directive: BrnFormControl,
			inputs: ['value', 'defaultValue', 'disabled', 'readonly: readOnly', 'required', 'id', 'name', 'form'],
			outputs: ['valueChange', 'valueChangeDetails', 'touched'],
		},
	],
	host: {
		'[attr.id]': 'rootId()',
		'[attr.name]': 'null',
		'[attr.dir]': 'dir() ?? null',
		'[attr.data-mode]': 'settings.mode()',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'[attr.data-readonly]': 'readOnly() ? "" : null',
	},
})
export class BrnCalendarRoot<D> implements BrnCalendarRef<D>, OnChanges {
	private readonly _control = inject<BrnFormControl<BrnCalendarValue<D>>>(BrnFormControl, { self: true });
	private readonly _adapter = injectDateAdapter<D>();
	private readonly _providedDirection = inject(BRN_TEXT_DIRECTION, { optional: true });
	private readonly _injector = inject(Injector);
	private readonly _ids = inject(BrnIds);
	private readonly _generatedId = this._ids.next('brn-calendar-root-');
	private readonly _now = this._adapter.now();
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	public readonly daysMark = this._ids.next('brn-calendar-days-');

	public readonly modeInput = input<BrnCalendarMode | undefined, BrnUnset<BrnCalendarMode>>(undefined, {
		alias: 'mode',
		transform: brnOptional,
	});
	public readonly min = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly max = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly dateDisabled = input<BrnCalendarDateDisabled<D> | undefined, BrnUnset<BrnCalendarDateDisabled<D>>>(
		undefined,
		{ transform: brnOptional },
	);
	public readonly today = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly defaultFocusedDate = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly month = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly weekStartsOnInput = input<number | undefined, unknown>(undefined, {
		alias: 'weekStartsOn',
		transform: brnCalendarOptionalNumber,
	});
	public readonly firstWeekContainsDateInput = input<BrnCalendarFirstWeekContainsDate | undefined, unknown>(undefined, {
		alias: 'firstWeekContainsDate',
		transform: brnCalendarOptionalFirstWeek,
	});
	public readonly numberOfMonthsInput = input<number | undefined, unknown>(undefined, {
		alias: 'numberOfMonths',
		transform: brnCalendarOptionalNumber,
	});
	public readonly pagedNavigation = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly disableNavigation = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly fixedWeeks = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly preserveTimeInput = input<boolean | undefined, unknown>(undefined, {
		alias: 'preserveTime',
		transform: brnOptionalBoolean,
	});
	public readonly minSelected = input<number | undefined, unknown>(undefined, { transform: brnCalendarOptionalNumber });
	public readonly maxSelected = input<number | undefined, unknown>(undefined, { transform: brnCalendarOptionalNumber });
	public readonly excludeDisabled = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly dir = input<BrnTextDirection | undefined, BrnUnset<BrnTextDirection>>(undefined, {
		transform: brnOptional,
	});

	public readonly focusedDateChange = output<D>();
	public readonly monthChange = output<D>();
	public readonly nextClick = output<D>();
	public readonly prevClick = output<D>();

	public readonly settings = injectBrnCalendarSettings({
		mode: this.modeInput,
		weekStartsOn: this.weekStartsOnInput,
		firstWeekContainsDate: this.firstWeekContainsDateInput,
		numberOfMonths: this.numberOfMonthsInput,
		preserveTime: this.preserveTimeInput,
	});

	private readonly _program = brnProgram<
		BrnCalendarState<D>,
		BrnCalendarEvent<D, Event>,
		BrnCalendarCommand<D, Event>,
		BrnDecision
	>({
		initial: BRN_CALENDAR_INITIAL,
		update: (state, event) => nextBrnCalendarState(state, event, untracked(this.context)),
		run: (command) => {
			brnRunCalendarCommand(command, {
				element: this.element,
				daysMark: this.daysMark,
				control: this._control,
				focusedDateChange: this.focusedDateChange,
				monthChange: this.monthChange,
				nextClick: this.nextClick,
				prevClick: this.prevClick,
				key: (date) => this.key(date),
				monthKey: (month) => this.monthKey(month),
				afterRender: (callback) => {
					afterNextRender(callback, { injector: this._injector });
				},
				shownDay: (key) => brnCalendarShownDay(untracked(this.context), untracked(this.place).month, key),
				focusMissed: (date, focus) => this.send({ type: 'day-focus-missed', date, focus }),
			});
		},
	});

	public readonly state = this._program.state;
	public readonly send = this._program.send;
	public readonly value = this._control.value;
	public readonly disabled = this._control.disabled;
	public readonly readOnly = this._control.readonly;
	public readonly name = this._control.name;
	public readonly form = this._control.form;
	public readonly rootId = computed(() => this._control.id() ?? this._generatedId);
	public readonly context = computed<BrnCalendarContext<D>>(() => ({
		dates: this._adapter,
		today: this.today() ?? this._now,
		defaultFocused: this.defaultFocusedDate() ?? null,
		month: this.month() ?? null,
		min: this.min() ?? null,
		max: this.max() ?? null,
		isDateDisabled: this.dateDisabled() ?? NEVER_DISABLED,
		weekStartsOn: this.settings.weekStartsOn(),
		numberOfMonths: this.settings.numberOfMonths(),
		pagedNavigation: this.pagedNavigation() ?? false,
		fixedWeeks: this.fixedWeeks() ?? false,
		disableNavigation: this.disableNavigation() ?? false,
		disabled: this.disabled(),
		readOnly: this.readOnly(),
		preserveTime: this.settings.preserveTime(),
		selection: brnCalendarSelectionOf(
			{
				mode: this.settings.mode(),
				required: this._control.required(),
				min: this.minSelected() ?? 0,
				max: this.maxSelected() ?? null,
				excludeDisabled: this.excludeDisabled() ?? false,
			},
			this.value(),
		),
	}));
	public readonly submission = computed(() => brnCalendarSubmission(this._adapter, this.context().selection));
	public readonly place = computed(() => brnCalendarPlace(this.state(), this.context()));
	public readonly months = computed(() => brnCalendarMonths(this.context(), this.place().month));
	public readonly focusedDate = computed(() => this.place().focused);
	public readonly previousDisabled = computed(() =>
		brnCalendarNavigationBlocked(this.state(), this.context(), this.place(), -1),
	);
	public readonly nextDisabled = computed(() =>
		brnCalendarNavigationBlocked(this.state(), this.context(), this.place(), 1),
	);
	public readonly navigationDisabled = computed(() => brnCalendarNavigationLocked(this.context()));
	public readonly view = computed(() => brnCalendarViewOf(this.state()));
	public readonly viewCells = computed(() => brnCalendarViewCells(this.state(), this.context()));
	public readonly viewYears = computed(() => brnCalendarViewYears(this.state(), this.context(), this.place()));

	ngOnChanges(changes: SimpleChanges<BrnCalendarRoot<D>>): void {
		if (changes.month !== undefined && !changes.month.firstChange) this.send({ type: 'month-input' });
	}

	public direction(): BrnTextDirection {
		return this.dir() ?? this._providedDirection?.() ?? brnTextDirectionOf(this.element);
	}

	public key(date: D): string {
		return brnCalendarDayKey(this._adapter, date);
	}

	public monthKey(month: D): string {
		return this.key(this._adapter.startOfMonth(month));
	}

	public labelId(month: D): string {
		return `${this.rootId()}-label-${this.monthKey(month)}`;
	}

	public marks(month: D, date: D): BrnCalendarDayMarks {
		return brnCalendarDayMarks(this.state(), this.context(), this.place(), month, date);
	}

	public weekNumber(date: D): number {
		return brnCalendarWeekNumber(this._adapter, date, {
			weekStartsOn: this.settings.weekStartsOn(),
			firstWeekContainsDate: this.settings.firstWeekContainsDate(),
		});
	}

	public holdsDay(target: EventTarget | null): boolean {
		return brnCalendarHoldsDay(target, this.daysMark);
	}

	public setValue(value: BrnCalendarValue<D>): void {
		this._control.setValue(value);
	}
}
