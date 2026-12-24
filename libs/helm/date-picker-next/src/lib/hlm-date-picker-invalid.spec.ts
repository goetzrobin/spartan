import type { Provider } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideZonedDateAdapter } from '@spartan-ng/brain/date-time';
import { HlmCalendarImports } from '@spartan-ng/helm/calendar-next';
import { HlmPopoverImports } from '@spartan-ng/helm/popover-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { HlmDatePickerImports } from '../index';
import { editFormat, field, inputGroup, parse, popup, trigger } from './hlm-date-picker-host.test';

const bad = new Date(Number.NaN);
const ok = new Date(2025, 5, 15);

const zones: readonly (readonly [string, Provider[]])[] = [
	['without a time zone', []],
	['with a time zone', [provideZonedDateAdapter('Asia/Tokyo')]],
];

async function shown(attributes: string, given: unknown, control: string, providers: Provider[]): Promise<void> {
	const picker = `<hlm-date-picker [editFormat]="editFormat" [parse]="parse" ${attributes}>
		${control}${popup('[today]="ok"')}
	</hlm-date-picker>`;
	const view = await render(picker, {
		imports: [...HlmDatePickerImports, ...HlmPopoverImports, ...HlmCalendarImports, ReactiveFormsModule],
		providers,
		componentProperties: { editFormat, parse, ok, given },
	});
	await view.fixture.whenStable();
}

const values = [
	['value', '[value]="given"', bad],
	['defaultValue', '[defaultValue]="given"', bad],
	['a form control', '[formControl]="given"', new FormControl(bad)],
] as const;

describe.each(zones)('a date picker with an invalid date, %s', (_zone, providers) => {
	it.each(values)('leaves the text field empty: %s', async (_name, attributes, given) => {
		await shown(attributes, given, inputGroup(), providers);
		expect(field()).toHaveValue('');
		await userEvent.click(field());
		expect(field()).toHaveValue('');
	});

	it.each(values)('shows the placeholder on the button: %s', async (_name, attributes, given) => {
		await shown(attributes, given, trigger(), providers);
		expect(screen.getByTestId('trigger')).toHaveTextContent('Pick a date');
	});

	it.each([
		...values,
		['min', '[min]="given"', bad],
		['max', '[max]="given"', bad],
		['dateDisabled', '[dateDisabled]="given"', bad],
		['dateDisabled, before', '[dateDisabled]="given"', { before: bad }],
	] as const)('opens on the month of today with every day open: %s', async (_name, attributes, given) => {
		await shown(attributes, given, trigger(), providers);
		await userEvent.click(screen.getByTestId('trigger'));
		expect(await screen.findByRole('grid', { name: 'June 2025' })).toBeInTheDocument();
		expect(document.querySelectorAll('[data-brn-calendar-day]:not([data-outside]):not(:disabled)')).toHaveLength(30);
		expect(screen.getByRole('button', { name: /next month/i })).toBeEnabled();
	});

	it.each([
		['min', '[min]="given.limit"', bad],
		['max', '[max]="given.limit"', bad],
		['dateDisabled', '[dateDisabled]="given.limit"', bad],
		['dateDisabled, before', '[dateDisabled]="given.limit"', { before: bad }],
	] as const)('takes a typed date: %s', async (_name, attributes, limit) => {
		const control = new FormControl<Date | null>(null);
		await shown(`[formControl]="given.control" ${attributes}`, { control, limit }, inputGroup(), providers);
		await userEvent.fill(field(), '10/06/2025');
		await userEvent.tab();
		expect(control.value).toEqual(new Date(2025, 5, 10));
	});

	it.each([
		['one date', '', bad, ''],
		['a list that starts with one', 'mode="multiple"', [bad, ok], '15/06/2025'],
		['a list of them', 'mode="multiple"', [bad, bad], ''],
		['the start of a range, as without a start', 'mode="range"', { start: bad, end: ok }, '15/06/2025 - 15/06/2025'],
		['the end of a range', 'mode="range"', { start: ok, end: bad }, '15/06/2025'],
	] as const)('shows the good dates only and opens: %s', async (_name, mode, given, text) => {
		await shown(`${mode} [value]="given" [displayFormat]="editFormat"`, given, inputGroup(), providers);
		expect(field()).toHaveValue(text);
		expect(field().hasAttribute('data-filled')).toBe(text !== '');
		await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
		expect(await screen.findByRole('grid', { name: 'June 2025' })).toBeInTheDocument();
	});

	it.each(values.slice(0, 2))('is not changed by the user at the start: %s', async (_name, attributes, given) => {
		await shown(attributes, given, inputGroup(), providers);
		expect(field()).not.toHaveAttribute('data-dirty');
	});

	it.each([
		['a list', 'mode="multiple" [maxSelected]="2"', [ok, bad]],
		['a list without the invalid date', 'mode="multiple" [maxSelected]="2"', [ok]],
		['a range', 'mode="range" [minSelected]="2"', { start: ok, end: bad }],
		['a range without the invalid date', 'mode="range" [minSelected]="2"', { start: ok, end: null }],
	] as const)('stays open after a press that keeps %s which is not complete', async (_name, mode, given) => {
		await shown(`${mode} [value]="given" required closeOnSelect`, given, trigger(), providers);
		await userEvent.click(screen.getByTestId('trigger'));
		await userEvent.click(await screen.findByRole('button', { name: /June 15/ }));
		expect(screen.getByTestId('popup')).toBeInTheDocument();
		expect(screen.getByTestId('trigger')).toHaveAttribute('aria-expanded', 'true');
	});
});

describe('a date picker with a time zone of its own and an invalid date', () => {
	it.each([
		...values,
		['min', '[min]="given"', bad],
		['max', '[max]="given"', bad],
		['dateDisabled, before', '[dateDisabled]="given"', { before: bad }],
	] as const)('opens with an empty field and every day open: %s', async (_name, attributes, given) => {
		await shown(`timeZone="Pacific/Kiritimati" ${attributes}`, given, inputGroup(), []);
		expect(field()).toHaveValue('');
		await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
		expect(await screen.findByRole('grid', { name: 'June 2025' })).toBeInTheDocument();
		expect(document.querySelectorAll('[data-brn-calendar-day]:not([data-outside]):not(:disabled)')).toHaveLength(30);
	});
});
