import { brnFocusCalendarDay } from './brn-calendar-runner';
import { BRN_CALENDAR_DAY_MARK, BRN_CALENDAR_MONTH_MARK, BRN_CALENDAR_ROOT_MARK } from './brn-calendar-token';

const key = (date: Date): string => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

function dayButton(date: Date, root: string): HTMLButtonElement {
	const button = document.createElement('button');
	button.setAttribute(BRN_CALENDAR_DAY_MARK, key(date));
	button.setAttribute(BRN_CALENDAR_MONTH_MARK, key(new Date(date.getFullYear(), date.getMonth(), 1)));
	button.setAttribute(BRN_CALENDAR_ROOT_MARK, root);
	return button;
}

function run(element: HTMLElement, date: Date): Date[] {
	const missed: Date[] = [];
	brnFocusCalendarDay(date, new Date(date.getFullYear(), date.getMonth(), 1), {
		element,
		daysMark: 'days-1',
		key,
		monthKey: (month) => key(new Date(month.getFullYear(), month.getMonth(), 1)),
		afterRender: (callback) => callback(),
		focusMissed: (day) => missed.push(day),
	});
	return missed;
}

describe('the focus-day command of the calendar runner', () => {
	const date = new Date(2026, 4, 15);
	let element: HTMLElement;

	beforeEach(() => {
		element = document.createElement('div');
		document.body.append(element);
	});

	afterEach(() => element.remove());

	it('focuses the day and reports no miss', () => {
		const button = dayButton(date, 'days-1');
		element.append(button);
		expect(run(element, date)).toEqual([]);
		expect(document.activeElement).toBe(button);
	});

	it('reports a miss when no day button of this calendar shows the day', () => {
		element.append(dayButton(date, 'days-2'), dayButton(new Date(2026, 4, 16), 'days-1'));
		expect(run(element, date)).toEqual([date]);
	});

	it('reports a miss when the day button is disabled', () => {
		const button = dayButton(date, 'days-1');
		button.disabled = true;
		element.append(button);
		expect(run(element, date)).toEqual([date]);
		expect(document.activeElement).not.toBe(button);
	});

	it('reports a miss when the day button is there and enabled but does not take the focus', () => {
		const button = dayButton(date, 'days-1');
		button.hidden = true;
		element.append(button);
		expect(run(element, date)).toEqual([date]);
		expect(document.activeElement).not.toBe(button);
	});

	it('reports no miss for a day button that already has the focus', () => {
		const button = dayButton(date, 'days-1');
		element.append(button);
		button.focus();
		expect(run(element, date)).toEqual([]);
		expect(document.activeElement).toBe(button);
	});
});
