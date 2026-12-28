import type { BrnCalendarDates } from './brn-calendar-dates';
import type { BrnCalendarCommand, BrnCalendarContext, BrnCalendarState } from './brn-calendar-model';

export function day(iso: string): Date {
	return new Date(`${iso}T00:00:00Z`);
}

export function iso(date: Date): string {
	return date.toISOString().slice(0, 10);
}

function utc(year: number, month: number, date: number): Date {
	return new Date(Date.UTC(year, month, date));
}

export const BRN_CALENDAR_UTC_DATES: Required<BrnCalendarDates<Date>> = {
	add: (date, { days = 0, months = 0, years = 0 }) =>
		utc(date.getUTCFullYear() + years, date.getUTCMonth() + months, date.getUTCDate() + days),
	subtract: (date, { days = 0, months = 0, years = 0 }) =>
		utc(date.getUTCFullYear() - years, date.getUTCMonth() - months, date.getUTCDate() - days),
	set: (date, values) =>
		utc(values.year ?? date.getUTCFullYear(), values.month ?? date.getUTCMonth(), values.day ?? date.getUTCDate()),
	compare: (a, b) => a.getTime() - b.getTime(),
	getYear: (date) => date.getUTCFullYear(),
	getMonth: (date) => date.getUTCMonth(),
	monthsInYear: () => 12,
	getDate: (date) => date.getUTCDate(),
	getTime: (date) => date.getTime(),
	getDay: (date) => date.getUTCDay(),
	startOfMonth: (date) => utc(date.getUTCFullYear(), date.getUTCMonth(), 1),
	endOfMonth: (date) => utc(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
	startOfDay: (date) => utc(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
	getIsoDay: (date) => date.toISOString().slice(0, 10),
	supportedDates: () => null,
};

const HOUR = 60 * 60 * 1000;

export function offsetDates(hours: number): BrnCalendarDates<Date> {
	const wall = (date: Date): Date => new Date(date.getTime() + hours * HOUR);
	const back = (date: Date): Date => new Date(date.getTime() - hours * HOUR);
	return {
		add: (date, duration) => back(BRN_CALENDAR_UTC_DATES.add(wall(date), duration)),
		subtract: (date, duration) => back(BRN_CALENDAR_UTC_DATES.subtract(wall(date), duration)),
		set: (date, values) => back(BRN_CALENDAR_UTC_DATES.set(wall(date), values)),
		compare: (a, b) => a.getTime() - b.getTime(),
		getYear: (date) => wall(date).getUTCFullYear(),
		getMonth: (date) => wall(date).getUTCMonth(),
		monthsInYear: () => 12,
		getDate: (date) => wall(date).getUTCDate(),
		getTime: (date) => date.getTime(),
		getDay: (date) => wall(date).getUTCDay(),
		startOfMonth: (date) => back(BRN_CALENDAR_UTC_DATES.startOfMonth(wall(date))),
		endOfMonth: (date) => back(BRN_CALENDAR_UTC_DATES.endOfMonth(wall(date))),
		startOfDay: (date) => back(BRN_CALENDAR_UTC_DATES.startOfDay(wall(date))),
		getIsoDay: (date) => BRN_CALENDAR_UTC_DATES.getIsoDay(wall(date)),
		supportedDates: () => null,
	};
}

export function isWeekend(date: Date): boolean {
	return date.getUTCDay() === 0 || date.getUTCDay() === 6;
}

export const BRN_CALENDAR_TABLE_CONTEXT: BrnCalendarContext<Date> = {
	dates: BRN_CALENDAR_UTC_DATES,
	today: day('2026-05-15'),
	defaultFocused: null,
	month: null,
	min: null,
	max: null,
	navStart: null,
	navEnd: null,
	supported: null,
	dateHidden: () => false,
	showOutsideDays: true,
	modifiers: {},
	dateDisabled: () => false,
	timeZone: null,
	weekStartsOn: 0,
	homeEndScope: 'week',
	tabStop: 'first-day',
	monthPickFocus: 'stay',
	numberOfMonths: 1,
	pagedNavigation: false,
	fixedWeeks: false,
	disableNavigation: false,
	disabled: false,
	readOnly: false,
	preserveTime: false,
	selection: { mode: 'single', value: null, required: false },
};

export function calendarContext(overrides: Partial<BrnCalendarContext<Date>> = {}): BrnCalendarContext<Date> {
	return { ...BRN_CALENDAR_TABLE_CONTEXT, ...overrides };
}

export const BRN_CALENDAR_TABLE_STARTS = {
	pristine: { kind: 'pristine' },
	resting: { kind: 'resting', focused: day('2026-05-15'), month: day('2026-05-01') },
	active: { kind: 'active', focused: day('2026-05-15'), month: day('2026-05-01') },
	arriving: { kind: 'arriving', focused: day('2026-05-15'), month: day('2026-05-01') },
	beyond: { kind: 'beyond', focused: day('2026-05-15'), month: day('2026-05-01'), on: day('2026-06-02') },
	moving: { kind: 'moving', focused: day('2026-05-15'), month: day('2026-05-01'), from: day('2026-05-13') },
	'resting-asking': {
		kind: 'resting-asking',
		focused: day('2026-05-15'),
		month: day('2026-05-01'),
		asked: day('2026-06-20'),
	},
	'active-asking': {
		kind: 'active-asking',
		focused: day('2026-05-15'),
		month: day('2026-05-01'),
		asked: day('2026-06-20'),
	},
	'arriving-asking': {
		kind: 'arriving-asking',
		focused: day('2026-05-15'),
		month: day('2026-05-01'),
		asked: day('2026-06-20'),
	},
	'beyond-asking': {
		kind: 'beyond-asking',
		focused: day('2026-05-15'),
		month: day('2026-05-01'),
		asked: day('2026-06-20'),
		on: day('2026-06-02'),
	},
	'moving-asking': {
		kind: 'moving-asking',
		focused: day('2026-05-15'),
		month: day('2026-05-01'),
		asked: day('2026-06-20'),
		from: day('2026-05-13'),
	},
	months: { kind: 'months', focused: day('2026-05-15'), month: day('2026-05-01'), cursor: day('2026-05-01') },
	years: { kind: 'years', focused: day('2026-05-15'), month: day('2026-05-01'), cursor: day('2026-05-01') },
	'months-moving': {
		kind: 'months-moving',
		focused: day('2026-05-15'),
		month: day('2026-05-01'),
		cursor: day('2026-06-01'),
		from: day('2026-05-01'),
	},
	'years-moving': {
		kind: 'years-moving',
		focused: day('2026-05-15'),
		month: day('2026-05-01'),
		cursor: day('2027-05-01'),
		from: day('2026-05-01'),
	},
} satisfies Record<string, BrnCalendarState<Date>>;

export type CalendarRow = keyof typeof BRN_CALENDAR_TABLE_STARTS;

export function calendarRowOf(state: BrnCalendarState<Date>): string {
	switch (state.kind) {
		case 'pristine': {
			return 'pristine';
		}
		case 'resting':
		case 'active':
		case 'arriving': {
			return `${state.kind} ${iso(state.focused)} in ${iso(state.month)}`;
		}
		case 'beyond': {
			return `${state.kind} ${iso(state.focused)} in ${iso(state.month)} on ${iso(state.on)}`;
		}
		case 'moving': {
			return `${state.kind} ${iso(state.focused)} in ${iso(state.month)} from ${iso(state.from)}`;
		}
		case 'resting-asking': {
			return `${state.kind} ${iso(state.focused)} in ${iso(state.month)} asked ${iso(state.asked)}`;
		}
		case 'active-asking':
		case 'arriving-asking': {
			return `${state.kind} ${iso(state.focused)} in ${iso(state.month)} asked ${iso(state.asked)}`;
		}
		case 'beyond-asking': {
			return `${state.kind} ${iso(state.focused)} in ${iso(state.month)} asked ${iso(state.asked)} on ${iso(state.on)}`;
		}
		case 'moving-asking': {
			return `${state.kind} ${iso(state.focused)} in ${iso(state.month)} asked ${iso(state.asked)} from ${iso(state.from)}`;
		}
		case 'months':
		case 'years': {
			return `${state.kind} ${iso(state.focused)} in ${iso(state.month)} at ${iso(state.cursor)}`;
		}
		case 'months-moving':
		case 'years-moving': {
			return `${state.kind} ${iso(state.focused)} in ${iso(state.month)} at ${iso(state.cursor)} from ${iso(state.from)}`;
		}
	}
}

export const calendarTold = (commands: readonly BrnCalendarCommand<Date, string>[]): string[] =>
	commands.flatMap((command) => {
		switch (command.type) {
			case 'emit-focused-change': {
				return [`focused ${iso(command.date)}`];
			}
			case 'emit-month-change': {
				return [`month ${iso(command.month)}`];
			}
			case 'focus-day': {
				return [`focus ${iso(command.date)}`];
			}
			case 'propose-change': {
				const { focused, month } = command.moved;
				return [
					...(focused === null ? [] : [`carries focused ${iso(focused)}`]),
					...(month === null ? [] : [`carries month ${iso(month)}`]),
				];
			}
			case 'focus-cell':
			case 'report-kept':
			case 'prevent-default':
			case 'emit-nav-click': {
				return [];
			}
		}
	});
