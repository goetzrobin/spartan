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

interface Miss {
	readonly date: Date;
	readonly focusInDays: boolean;
}

function run(element: HTMLElement, date: Date): Miss[] {
	const missed: Miss[] = [];
	brnFocusCalendarDay(date, new Date(date.getFullYear(), date.getMonth(), 1), {
		element,
		daysMark: 'days-1',
		key,
		monthKey: (month) => key(new Date(month.getFullYear(), month.getMonth(), 1)),
		afterRender: (callback) => callback(),
		focusMissed: (day, focusInDays) => missed.push({ date: day, focusInDays }),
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
		expect(run(element, date)).toEqual([{ date, focusInDays: false }]);
	});

	it('reports a miss when the day button is disabled', () => {
		const button = dayButton(date, 'days-1');
		button.disabled = true;
		element.append(button);
		expect(run(element, date)).toEqual([{ date, focusInDays: false }]);
		expect(document.activeElement).not.toBe(button);
	});

	it('reports a miss when the day button is there and enabled but does not take the focus', () => {
		const button = dayButton(date, 'days-1');
		button.hidden = true;
		element.append(button);
		expect(run(element, date)).toEqual([{ date, focusInDays: false }]);
		expect(document.activeElement).not.toBe(button);
	});

	it('reports no miss for a day button that already has the focus', () => {
		const button = dayButton(date, 'days-1');
		element.append(button);
		button.focus();
		expect(run(element, date)).toEqual([]);
		expect(document.activeElement).toBe(button);
	});

	it('reports that the focus is still on a day of this calendar after a miss', () => {
		const other = dayButton(new Date(2026, 4, 13), 'days-1');
		element.append(other);
		other.focus();
		expect(run(element, date)).toEqual([{ date, focusInDays: true }]);
	});

	it('does not count a day of another calendar as its own', () => {
		const other = dayButton(new Date(2026, 4, 13), 'days-2');
		element.append(other);
		other.focus();
		expect(run(element, date)).toEqual([{ date, focusInDays: false }]);
	});

	it('reports no miss for a day it focused inside a shadow root', () => {
		const host = document.createElement('div');
		element.append(host);
		const shadow = host.attachShadow({ mode: 'open' });
		const inner = document.createElement('div');
		const button = dayButton(date, 'days-1');
		inner.append(button);
		shadow.append(inner);
		expect(run(inner, date)).toEqual([]);
		expect(shadow.activeElement).toBe(button);
	});
});
