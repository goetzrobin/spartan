import { brnFocusCalendarDay } from './brn-calendar-runner';
import { BRN_CALENDAR_DAY_MARK, BRN_CALENDAR_MONTH_MARK, BRN_CALENDAR_ROOT_MARK } from './brn-calendar-token';
import type { BrnCalendarFocusSeen } from './model/brn-calendar-model';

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
	readonly focus: BrnCalendarFocusSeen<Date>;
}

const elsewhere = { kind: 'elsewhere' } as const;

function shownDay(text: string): Date | null {
	const [year, month, date] = text.split('-').map(Number);
	if (year === undefined || month === undefined || date === undefined) return null;
	return month === 4 || (month === 3 && date === 1) ? new Date(year, month, date) : null;
}

function run(element: HTMLElement, date: Date, takesFocus = true): Miss[] {
	const missed: Miss[] = [];
	brnFocusCalendarDay(date, new Date(date.getFullYear(), date.getMonth(), 1), {
		element,
		daysMark: 'days-1',
		key,
		monthKey: (month) => key(new Date(month.getFullYear(), month.getMonth(), 1)),
		afterRender: (callback) => callback(),
		takesFocus: () => takesFocus,
		shownDay,
		focusMissed: (day, focus) => missed.push({ date: day, focus }),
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

	it('leaves the focus where it is and reports a miss when the owner of the calendar has closed it', () => {
		element.append(dayButton(date, 'days-1'));
		const before = document.activeElement;
		expect(run(element, date, false)).toEqual([{ date, focus: elsewhere }]);
		expect(document.activeElement).toBe(before);
	});

	it('reports the day of this calendar that has the focus when the owner has closed it', () => {
		const focused = new Date(2026, 4, 14);
		const button = dayButton(focused, 'days-1');
		element.append(button, dayButton(date, 'days-1'));
		button.focus();
		expect(run(element, date, false)).toEqual([{ date, focus: { kind: 'on-day', date: focused } }]);
		expect(document.activeElement).toBe(button);
	});

	it('reports a miss when no day button of this calendar shows the day', () => {
		element.append(dayButton(date, 'days-2'), dayButton(new Date(2026, 4, 16), 'days-1'));
		expect(run(element, date)).toEqual([{ date, focus: elsewhere }]);
	});

	it('reports a miss when the day button is disabled', () => {
		const button = dayButton(date, 'days-1');
		button.disabled = true;
		element.append(button);
		expect(run(element, date)).toEqual([{ date, focus: elsewhere }]);
		expect(document.activeElement).not.toBe(button);
	});

	it('reports a miss when the day button is there and enabled but does not take the focus', () => {
		const button = dayButton(date, 'days-1');
		button.hidden = true;
		element.append(button);
		expect(run(element, date)).toEqual([{ date, focus: elsewhere }]);
		expect(document.activeElement).not.toBe(button);
	});

	it('reports no miss for a day button that already has the focus', () => {
		const button = dayButton(date, 'days-1');
		element.append(button);
		button.focus();
		expect(run(element, date)).toEqual([]);
		expect(document.activeElement).toBe(button);
	});

	it('reports the day of this calendar the focus is on after a miss', () => {
		const other = dayButton(new Date(2026, 4, 13), 'days-1');
		element.append(other);
		other.focus();
		expect(run(element, date)).toEqual([{ date, focus: { kind: 'on-day', date: new Date(2026, 4, 13) } }]);
	});

	it('tells the day the focus is on apart from the day the focus came from', () => {
		const from = dayButton(new Date(2026, 4, 13), 'days-1');
		const other = dayButton(new Date(2026, 4, 18), 'days-1');
		element.append(from, other);
		other.focus();
		expect(run(element, date)).toEqual([{ date, focus: { kind: 'on-day', date: new Date(2026, 4, 18) } }]);
	});

	it('reports the focus elsewhere when it is on a day button the calendar does not show', () => {
		const stale = dayButton(new Date(2026, 7, 13), 'days-1');
		element.append(stale);
		stale.focus();
		expect(run(element, date)).toEqual([{ date, focus: elsewhere }]);
	});

	it('reports the outside copy of a day apart from the day itself, with the month of its grid', () => {
		const copy = dayButton(new Date(2026, 4, 13), 'days-1');
		copy.setAttribute(BRN_CALENDAR_MONTH_MARK, key(new Date(2026, 3, 1)));
		element.append(copy, dayButton(new Date(2026, 3, 1), 'days-1'));
		copy.focus();
		expect(run(element, date)).toEqual([
			{ date, focus: { kind: 'on-outside-day', date: new Date(2026, 4, 13), month: new Date(2026, 3, 1) } },
		]);
	});

	it('does not count a day of another calendar as its own', () => {
		const other = dayButton(new Date(2026, 4, 13), 'days-2');
		element.append(other);
		other.focus();
		expect(run(element, date)).toEqual([{ date, focus: elsewhere }]);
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

	it('reports the day the focus is on inside a shadow root after a miss', () => {
		const host = document.createElement('div');
		element.append(host);
		const shadow = host.attachShadow({ mode: 'open' });
		const inner = document.createElement('div');
		const other = dayButton(new Date(2026, 4, 13), 'days-1');
		inner.append(other);
		shadow.append(inner);
		other.focus();
		expect(shadow.activeElement).toBe(other);
		expect(document.activeElement).toBe(host);
		expect(run(inner, date)).toEqual([{ date, focus: { kind: 'on-day', date: new Date(2026, 4, 13) } }]);
	});

	it('reports no miss for a day it focused in the document of a frame', () => {
		const frame = document.createElement('iframe');
		element.append(frame);
		const inner = frame.contentDocument;
		if (inner === null) throw new Error('the frame has no document');
		const host = inner.createElement('div');
		const button = inner.createElement('button');
		button.setAttribute(BRN_CALENDAR_DAY_MARK, key(date));
		button.setAttribute(BRN_CALENDAR_MONTH_MARK, key(new Date(2026, 4, 1)));
		button.setAttribute(BRN_CALENDAR_ROOT_MARK, 'days-1');
		host.append(button);
		inner.body.append(host);
		expect(run(host, date)).toEqual([]);
		expect(inner.activeElement).toBe(button);
	});

	it('reports the day the focus is on in the document of a frame after a miss', () => {
		const frame = document.createElement('iframe');
		element.append(frame);
		const inner = frame.contentDocument;
		if (inner === null) throw new Error('the frame has no document');
		const host = inner.createElement('div');
		const other = inner.createElement('button');
		other.setAttribute(BRN_CALENDAR_DAY_MARK, key(new Date(2026, 4, 13)));
		other.setAttribute(BRN_CALENDAR_MONTH_MARK, key(new Date(2026, 4, 1)));
		other.setAttribute(BRN_CALENDAR_ROOT_MARK, 'days-1');
		host.append(other);
		inner.body.append(host);
		other.focus();
		expect(run(host, date)).toEqual([{ date, focus: { kind: 'on-day', date: new Date(2026, 4, 13) } }]);
	});
});
