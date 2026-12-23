import {
	afterNextRender,
	computed,
	DestroyRef,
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
import { BRN_FORM_CONTROL_OPTIONS, BrnFormControl } from '@spartan-ng/brain/form-control-next';
import {
	brnCalendarOptionalFirstWeek,
	brnCalendarOptionalNumber,
	injectBrnCalendarSettings,
} from './brn-calendar-config';
import { brnCalendarContextOf, brnCalendarLimitsOf } from './brn-calendar-context';
import {
	brnCalendarControlOptions,
	type BrnCalendarDateDisabled,
	type BrnCalendarDateHidden,
} from './brn-calendar-control';
import { brnRunCalendarCommand } from './brn-calendar-runner';
import {
	BRN_CALENDAR,
	BRN_CALENDAR_OWNER,
	brnCalendarHoldsDay,
	type BrnCalendarOwner,
	type BrnCalendarRef,
} from './brn-calendar-token';
import { injectBrnCalendarZones } from './brn-calendar-zones';
import { brnCalendarDayKey } from './model/brn-calendar-availability';
import {
	BRN_CALENDAR_INITIAL,
	type BrnCalendarCommand,
	type BrnCalendarContext,
	type BrnCalendarEvent,
	type BrnCalendarHomeEndScope,
	type BrnCalendarModifiers,
	type BrnCalendarMonthPickFocus,
	type BrnCalendarState,
	type BrnCalendarTabStop,
} from './model/brn-calendar-model';
import { brnCalendarPlace } from './model/brn-calendar-place';
import { type BrnCalendarMode, brnCalendarSubmission, type BrnCalendarValue } from './model/brn-calendar-selection';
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
	private readonly _owner = inject(BRN_CALENDAR_OWNER, { self: true, optional: true }) as BrnCalendarOwner<D> | null;
	private readonly _zones = injectBrnCalendarZones<D>(() => this.timeZone(), this._owner);
	private readonly _providedDirection = inject(BRN_TEXT_DIRECTION, { optional: true });
	private readonly _injector = inject(Injector);
	private readonly _ids = inject(BrnIds);
	private readonly _generatedId = this._ids.next('brn-calendar-root-');
	private readonly _now = this._zones.datesIn(undefined).now();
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
	public readonly startMonth = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly endMonth = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly dateHidden = input<BrnCalendarDateHidden<D> | undefined, BrnUnset<BrnCalendarDateHidden<D>>>(
		undefined,
		{ transform: brnOptional },
	);
	public readonly modifiers = input<BrnCalendarModifiers<D> | undefined, BrnUnset<BrnCalendarModifiers<D>>>(undefined, {
		transform: brnOptional,
	});
	public readonly showOutsideDays = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly today = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly defaultFocusedDate = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly month = input<D | undefined, BrnUnset<D>>(undefined, { transform: brnOptional });
	public readonly timeZone = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly weekStartsOnInput = input<number | undefined, unknown>(undefined, {
		alias: 'weekStartsOn',
		transform: brnCalendarOptionalNumber,
	});
	public readonly firstWeekContainsDateInput = input<BrnCalendarFirstWeekContainsDate | undefined, unknown>(undefined, {
		alias: 'firstWeekContainsDate',
		transform: brnCalendarOptionalFirstWeek,
	});
	public readonly isoWeekInput = input<boolean | undefined, unknown>(undefined, {
		alias: 'ISOWeek',
		transform: brnOptionalBoolean,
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
	public readonly homeEndScopeInput = input<BrnCalendarHomeEndScope | undefined, BrnUnset<BrnCalendarHomeEndScope>>(
		undefined,
		{ alias: 'homeEndScope', transform: brnOptional },
	);
	public readonly tabStopInput = input<BrnCalendarTabStop | undefined, BrnUnset<BrnCalendarTabStop>>(undefined, {
		alias: 'tabStop',
		transform: brnOptional,
	});
	public readonly monthPickFocusInput = input<
		BrnCalendarMonthPickFocus | undefined,
		BrnUnset<BrnCalendarMonthPickFocus>
	>(undefined, { alias: 'monthPickFocus', transform: brnOptional });
	public readonly minSelected = input<number | undefined, unknown>(undefined, { transform: brnCalendarOptionalNumber });
	public readonly maxSelected = input<number | undefined, unknown>(undefined, { transform: brnCalendarOptionalNumber });
	public readonly excludeDisabled = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly resetOnSelectInput = input<boolean | undefined, unknown>(undefined, {
		alias: 'resetOnSelect',
		transform: brnOptionalBoolean,
	});
	public readonly dir = input<BrnTextDirection | undefined, BrnUnset<BrnTextDirection>>(undefined, {
		transform: brnOptional,
	});

	public readonly focusedDateChange = output<D>();
	public readonly monthChange = output<D>();
	public readonly nextClick = output<D>();
	public readonly prevClick = output<D>();

	public readonly settings = injectBrnCalendarSettings({
		mode: () => this._owner?.mode() ?? this.modeInput(),
		weekStartsOn: this.weekStartsOnInput,
		firstWeekContainsDate: this.firstWeekContainsDateInput,
		ISOWeek: this.isoWeekInput,
		numberOfMonths: this.numberOfMonthsInput,
		preserveTime: this.preserveTimeInput,
		homeEndScope: this.homeEndScopeInput,
		tabStop: this.tabStopInput,
		monthPickFocus: this.monthPickFocusInput,
		resetOnSelect: this.resetOnSelectInput,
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
				selectionKept: (cause) => this._owner?.selectionKept(cause),
				changeSettled: (outcome, moved, previous) => this.send({ type: 'change-settled', outcome, moved, previous }),
				calendar: this,
				key: (date) => this.key(date),
				monthKey: (month) => this.monthKey(month),
				afterRender: (callback) => {
					afterNextRender(callback, { injector: this._injector });
				},
				takesFocus: () => untracked(() => this._owner?.takesFocus() ?? true),
				shownDay: (key) => brnCalendarShownDay(untracked(this.context), untracked(this.place).month, key),
				focusMissed: (date, focus) => this.send({ type: 'day-focus-missed', date, focus }),
			});
		},
	});

	public readonly state = this._program.state;
	public readonly send = this._program.send;
	public readonly value = this._control.value;
	public readonly disabled = computed(() => this._control.disabled() || this._owner?.disabled() === true);
	public readonly readOnly = computed(() => this._control.readonly() || this._owner?.readOnly() === true);
	public readonly name = this._control.name;
	public readonly form = this._control.form;
	public readonly rootId = computed(() => this._control.id() ?? this._generatedId);
	public readonly dates = this._zones.dates;
	public readonly limits = computed(() => brnCalendarLimitsOf(this, this._owner));
	public readonly context = computed<BrnCalendarContext<D>>(() =>
		brnCalendarContextOf(this.dates(), this.today() ?? this._now, this._control.required(), this, this._owner),
	);
	public readonly submission = computed(() => brnCalendarSubmission(this.dates(), this.context().selection));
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

	constructor() {
		inject(DestroyRef).onDestroy(this._program.dispose);
		this._zones.watchOwner((previous) => this.send({ type: 'time-zone-input', previous }));
	}

	ngOnChanges(changes: SimpleChanges<BrnCalendarRoot<D>>): void {
		if (changes.timeZone !== undefined && !changes.timeZone.firstChange) {
			this.send({ type: 'time-zone-input', previous: this._zones.datesIn(changes.timeZone.previousValue) });
		}
		if (changes.month !== undefined && !changes.month.firstChange) this.send({ type: 'month-input' });
	}

	public direction(): BrnTextDirection {
		return this.dir() ?? this._providedDirection?.() ?? brnTextDirectionOf(this.element);
	}

	public key(date: D): string {
		return brnCalendarDayKey(this.context(), date);
	}

	public monthKey(month: D): string {
		return this.key(this.dates().startOfMonth(month));
	}

	public labelId(month: D): string {
		return `${this.rootId()}-label-${this.monthKey(month)}`;
	}

	public marks(month: D, date: D): BrnCalendarDayMarks {
		return brnCalendarDayMarks(this.state(), this.context(), this.place(), month, date);
	}

	public weekNumber(date: D): number | null {
		return brnCalendarWeekNumber(this.dates(), date, {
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
