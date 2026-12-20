import { nativeContext, nativeDates } from './brn-calendar-native.test';
import { brnCalendarNavMonths } from './model/brn-calendar-availability';
import { BRN_CALENDAR_INITIAL, type BrnCalendarContext } from './model/brn-calendar-model';
import { brnCalendarPlace } from './model/brn-calendar-place';
import { type BrnCalendarDayMarks, brnCalendarDayMarks } from './model/brn-calendar-views';

const sameDay = (a: Date, b: Date): boolean => nativeDates.isSameDay(a, b);

function marks(month: Date, date: Date, overrides: Partial<BrnCalendarContext<Date>>): BrnCalendarDayMarks {
	const settings = nativeContext(overrides);
	return brnCalendarDayMarks(
		BRN_CALENDAR_INITIAL,
		settings,
		brnCalendarPlace(BRN_CALENDAR_INITIAL, settings),
		month,
		date,
	);
}

describe('the marks of a day (react-day-picker createGetModifiers)', () => {
	const displayedMonth = new Date(2022, 10, 1);
	const date1 = new Date(2022, 9, 30);
	const date2 = new Date(2022, 10, 10);
	const date3 = new Date(2022, 10, 11);
	const date4 = new Date(2022, 10, 12);
	const date5 = new Date(2022, 10, 13);
	const date6 = new Date(2022, 10, 14);
	const date7 = new Date(2022, 11, 1);
	const props: Partial<BrnCalendarContext<Date>> = {
		dateDisabled: (date) => sameDay(date, date2),
		dateHidden: (date) => sameDay(date, date3),
		modifiers: {
			custom: (date) => sameDay(date, date4),
			selected: (date) => sameDay(date, date6),
		},
		selection: { mode: 'single', value: date7, required: false },
		showOutsideDays: true,
		today: date5,
	};

	describe('default props', () => {
		it('return the custom modifiers for a given day [rdp-88]', () => {
			expect(marks(displayedMonth, date4, props).modifiers).toContain('custom');
			expect(marks(displayedMonth, date2, props).modifiers).not.toContain('custom');
		});

		it("return the custom 'selected' modifier for a given day [rdp-89]", () => {
			expect(marks(displayedMonth, date6, props).selected).toBe(true);
			expect(marks(displayedMonth, date6, props).selectedSingle).toBe(true);
		});

		it('lets a custom modifier set a built-in flag only for selected', () => {
			const named = {
				...props,
				modifiers: {
					disabled: (date: Date) => sameDay(date, date4),
					hidden: (date: Date) => sameDay(date, date4),
					today: (date: Date) => sameDay(date, date4),
					outside: (date: Date) => sameDay(date, date4),
				},
			};
			expect(marks(displayedMonth, date4, named)).toMatchObject({
				disabled: false,
				closed: false,
				hidden: false,
				today: false,
				outside: false,
				selected: false,
				modifiers: ['disabled', 'hidden', 'today', 'outside'],
			});
		});

		it('return the hidden modifier for a given day [rdp-91]', () => {
			expect(marks(displayedMonth, date3, props)).toMatchObject({
				hidden: true,
				focused: false,
				disabled: false,
				outside: false,
				today: false,
			});
			expect(marks(displayedMonth, date2, props).hidden).toBe(false);
		});
	});

	describe('with startMonth and endMonth props', () => {
		const startMonth = new Date(2022, 10, 30);
		const endMonth = new Date(2022, 10, 1);
		const bounded = { ...props, ...brnCalendarNavMonths(nativeDates, startMonth, endMonth) };

		it('return the modifiers for a given day before the displayed month [rdp-95]', () => {
			expect(marks(displayedMonth, date1, bounded)).toMatchObject({
				focused: false,
				disabled: false,
				hidden: true,
				outside: true,
				today: false,
				selected: false,
			});
		});

		it('return the modifiers for a given day after the displayed month [rdp-96]', () => {
			expect(
				marks(displayedMonth, date7, { ...bounded, selection: { mode: 'single', value: null, required: false } }),
			).toMatchObject({
				focused: false,
				disabled: false,
				hidden: true,
				outside: true,
				today: false,
				selected: false,
			});
		});
	});

	describe('an outside day when outside days are not shown', () => {
		it('is hidden in the grid of the other month and shown in its own', () => {
			expect(marks(displayedMonth, date1, { showOutsideDays: false }).hidden).toBe(true);
			expect(marks(new Date(2022, 9, 1), date1, { showOutsideDays: false }).hidden).toBe(false);
		});
	});
});
