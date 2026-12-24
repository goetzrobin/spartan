import type { Provider } from '@angular/core';
import { provideZonedDateAdapter } from '@spartan-ng/brain/date-time';
import { render, screen, within } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { HlmCalendarImports } from '../index';

const bad = new Date(Number.NaN);
const ok = new Date(2025, 5, 15);
const later = new Date(2025, 5, 20);
const march = new Date(2025, 2, 10);
const august = new Date(2025, 7, 10);

const zones: readonly (readonly [string, Provider[]])[] = [
	['without a time zone', []],
	['with a time zone', [provideZonedDateAdapter('Asia/Tokyo')]],
];

const layouts = [
	['alone', ''],
	['with a month', '[month]="ok"'],
	['with another month', '[month]="august"'],
	['with a month and a year select', '[month]="ok" captionLayout="dropdown"'],
] as const;

/** Everything a person can see or reach in a calendar, without its generated ids. */
function look(testId: string): readonly string[] {
	const calendar = screen.getByTestId(testId);
	const marks = (element: Element): string =>
		[...element.attributes]
			.filter(
				({ name }) =>
					(name.startsWith('data-') && !['data-brn-calendar-root', 'data-focused'].includes(name)) ||
					name === 'tabindex',
			)
			.map(({ name, value }) => `${name}=${value}`)
			.sort()
			.join(' ');
	const controls = [...calendar.querySelectorAll<HTMLButtonElement | HTMLOptionElement>('button, option')];
	return [
		...[...calendar.querySelectorAll('[role="grid"], table')].map(
			(grid) => `grid ${grid.querySelectorAll('tr').length}`,
		),
		...controls.map((element) => `${element.textContent?.trim()} ${element.disabled} ${marks(element)}`),
	];
}

async function both(attributes: string, given: unknown, unset: unknown, providers: Provider[], today = '[today]="ok"') {
	const one = (testId: string, value: string): string =>
		`<div data-testid="${testId}"><hlm-calendar ${`${today} ${attributes}`.replaceAll('GIVEN', value)} /></div>`;
	const view = await render(one('given', 'given') + one('unset', 'unset'), {
		imports: [...HlmCalendarImports],
		providers,
		componentProperties: { ok, later, march, august, given, unset },
	});
	await view.fixture.whenStable();
	const name = attributes.includes('august') ? 'August 2025' : 'June 2025';
	expect(screen.getAllByRole('grid', { name })).toHaveLength(2);
}

/** Picks a day of June in both calendars. */
async function pick(day: string): Promise<void> {
	for (const testId of ['given', 'unset']) {
		await userEvent.click(within(screen.getByTestId(testId)).getByText(day, { selector: '[data-brn-calendar-day]' }));
	}
	await vi.waitFor(() => {
		const picked = screen.getByTestId('unset').querySelectorAll('[data-selected]');
		expect(picked.length).toBeGreaterThan(1);
	});
}

async function ignored(attributes: string, given: unknown, unset: unknown, providers: Provider[]): Promise<void> {
	await both(attributes, given, unset, providers);
	expect(look('unset').length).toBeGreaterThan(10);
	expect(look('given')).toEqual(look('unset'));
}

const named = (input: string): RegExp => new RegExp(`\`${input}\` .*invalid date.*Fix: `, 's');

const matchers = [
	['a date', bad, undefined],
	['a list', [bad, later], [later]],
	['before', { before: bad }, undefined],
	['after', { after: bad }, undefined],
	['from', { from: bad, to: later }, undefined],
	['to', { from: ok, to: bad }, undefined],
	['before, with an after', { before: bad, after: ok }, { after: ok }],
	['after, with a before', { before: later, after: bad }, { before: later }],
] as const;

describe.each(zones)('a calendar with an invalid date, %s', (_zone, providers) => {
	it.each([
		['month', '[month]="GIVEN"'],
		['defaultFocusedDate', '[defaultFocusedDate]="GIVEN"'],
		['defaultFocusedDate', '[defaultFocusedDate]="GIVEN" [month]="ok"'],
		['defaultFocusedDate', '[defaultFocusedDate]="GIVEN" [value]="ok"'],
		['month', '[month]="GIVEN" [min]="march"'],
		['month', '[month]="GIVEN" [startMonth]="march"'],
		['defaultFocusedDate', '[defaultFocusedDate]="GIVEN" [min]="march"'],
	])('throws an error that names the input: %s in %s', async (input, attributes) => {
		await expect(both(attributes, bad, undefined, providers)).rejects.toThrow(named(input));
	});

	it.each(['[month]="GIVEN"', '[defaultFocusedDate]="GIVEN"'])('takes null as not set: %s', async (attributes) => {
		await ignored(attributes, null, undefined, providers);
	});

	describe.each(layouts)('%s', (_layout, layout) => {
		it.each([
			['value', '[value]="GIVEN"', bad, null],
			['a list that ends with one', 'mode="multiple" [value]="GIVEN"', [later, bad], [later]],
			['a list that starts with one', 'mode="multiple" [value]="GIVEN"', [bad, later], [later]],
			['the start of a range', 'mode="range" [value]="GIVEN"', { start: bad, end: later }, { start: null, end: later }],
			['the end of a range', 'mode="range" [value]="GIVEN"', { start: ok, end: bad }, { start: ok, end: null }],
			['defaultValue', '[defaultValue]="GIVEN"', bad, null],
			['min', '[min]="GIVEN"', bad, undefined],
			['max', '[max]="GIVEN"', bad, undefined],
			['startMonth', '[startMonth]="GIVEN"', bad, undefined],
			['endMonth', '[endMonth]="GIVEN"', bad, undefined],
		] as const)('ignores it: %s', async (_name, attributes, given, unset) => {
			await ignored(`${attributes} ${layout}`, given, unset, providers);
		});
	});

	it.each([
		['a min', '[value]="GIVEN" [min]="march"'],
		['a first month', '[value]="GIVEN" [startMonth]="march"'],
		['a date to focus', '[value]="GIVEN" [defaultFocusedDate]="ok"'],
	])('ignores an invalid value beside %s', async (_name, attributes) => {
		await ignored(attributes, bad, null, providers);
	});

	it('does not count an invalid date of a list as one of the most that can be picked', async () => {
		const attributes = 'mode="multiple" [maxSelected]="2" [defaultValue]="GIVEN"';
		await both(attributes, [later, bad], [later], providers);
		await pick('25');
		expect(look('given')).toEqual(look('unset'));
	});

	it.each([
		['from', { from: bad, to: later }],
		['to', { from: later, to: bad }],
	])('picks a range over a disabled range with an invalid %s', async (_name, given) => {
		const attributes = 'mode="range" excludeDisabled [defaultValue]="{ start: ok, end: null }" [dateDisabled]="GIVEN"';
		await both(attributes, given, undefined, providers);
		await pick('25');
		expect(look('given')).toEqual(look('unset'));
	});

	describe.each(['dateDisabled', 'dateHidden'])('%s', (input) => {
		it.each(matchers)('ignores it: %s', async (_name, given, unset) => {
			await ignored(`[${input}]="GIVEN"`, given, unset, providers);
		});
	});

	it.each(matchers)('ignores it: modifiers, %s', async (_name, given, unset) => {
		await ignored(
			'[modifiers]="GIVEN"',
			{ marked: given },
			unset === undefined ? undefined : { marked: unset },
			providers,
		);
	});

	describe('today', () => {
		beforeEach(() => {
			vi.useFakeTimers({ toFake: ['Date'], now: ok });
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		it.each(layouts)('takes the clock instead: %s', async (_layout, layout) => {
			await both(layout, bad, undefined, providers, '[today]="GIVEN"');
			expect(look('given')).toEqual(look('unset'));
		});

		it.each([
			['a min', '[min]="march"'],
			['a first month', '[startMonth]="march"'],
			['a value', '[value]="later"'],
			['a date to focus', '[defaultFocusedDate]="later"'],
		])('takes the clock instead beside %s', async (_name, attributes) => {
			await both(attributes, bad, undefined, providers, '[today]="GIVEN"');
			expect(look('given')).toEqual(look('unset'));
		});
	});
});
