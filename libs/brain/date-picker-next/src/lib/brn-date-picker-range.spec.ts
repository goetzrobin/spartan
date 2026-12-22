import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { at, datePickerImports, dayOf, editFormat, field, parse } from './brn-date-picker-host.test';

const june = (day: number): Date => at(2024, 6, day);

async function picker(attributes = '', properties: object = {}) {
	const changed = vi.fn();
	const view = await render(
		`<form>
			<div brnDatePicker mode="range" name="stay" [editFormat]="editFormat" [parse]="parse"
				(valueChange)="changed($event)" ${attributes}>
				<input brnDatePickerInput aria-label="Dates" />
				<button brnDatePickerClear aria-label="Clear"></button>
				<button brnDatePickerTrigger data-testid="trigger"><brn-date-picker-value placeholder="Pick dates" /></button>
				<brn-date-picker-inputs /><brn-test-date-popup />
			</div>
		</form>`,
		{ imports: datePickerImports, componentProperties: { changed, editFormat, parse, ...properties } },
	);
	await view.fixture.whenStable();
	return { changed };
}

const typed = async (text: string): Promise<void> => {
	await userEvent.click(field());
	await userEvent.fill(field(), text);
	field().blur();
	await new Promise((resolve) => setTimeout(resolve, 50));
};
const submitted = (): FormDataEntryValue[] => {
	const form = document.querySelector('form');
	if (form === null) throw new Error('no form');
	return new FormData(form).getAll('stay');
};
const open = async (): Promise<void> => {
	await userEvent.click(screen.getByTestId('trigger'));
	await screen.findByTestId('popup');
};

describe('a date picker of a range', () => {
	it('sets the start with the first press and the end with the second, and submits both', async () => {
		const { changed } = await picker();
		await open();
		await userEvent.click(dayOf(june(15)));
		expect(changed).toHaveBeenLastCalledWith({ start: june(15), end: june(15) });
		await userEvent.click(dayOf(june(20)));
		await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith({ start: june(15), end: june(20) }));
		await vi.waitFor(() => expect(submitted()).toEqual(['2024-06-15', '2024-06-20']));
		expect(screen.getByTestId('trigger')).toHaveTextContent('Sat Jun 15 2024 - Thu Jun 20 2024');
		expect(screen.getByTestId('popup')).toBeInTheDocument();
	});

	it('closes with closeOnSelect at the press that sets the end, not at the one that sets the start', async () => {
		await picker('closeOnSelect');
		await open();
		await userEvent.click(dayOf(june(15)));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(screen.getByTestId('popup')).toBeInTheDocument();
		await userEvent.click(dayOf(june(20)));
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
	});

	it('takes one typed date as the range of that day, and turns two swapped ends', async () => {
		const { changed } = await picker();
		await typed('15/06/2024');
		expect(changed).toHaveBeenLastCalledWith({ start: june(15), end: june(15) });
		await typed('20/06/2024 - 15/06/2024');
		expect(changed).toHaveBeenLastCalledWith({ start: june(15), end: june(20) });
		expect(field()).toHaveValue('Sat Jun 15 2024 - Thu Jun 20 2024');
	});

	it.each([
		['too short', '15/06/2024 - 16/06/2024'],
		['too long', '15/06/2024 - 25/06/2024'],
		['three dates', '15/06/2024 - 18/06/2024 - 19/06/2024'],
	])('refuses a typed range that is %s, and empties the value', async (_name, text) => {
		const { changed } = await picker('minSelected="2" maxSelected="7" [defaultValue]="stay"', {
			stay: { start: june(10), end: june(13) },
		});
		await typed(text);
		expect(field()).toHaveValue(text);
		expect(field()).toHaveAttribute('aria-invalid', 'true');
		expect(changed).toHaveBeenCalledExactlyOnceWith(null);
		expect(submitted()).toEqual(['', '']);
	});

	it('clears both ends and gives null', async () => {
		const { changed } = await picker('[defaultValue]="stay"', { stay: { start: june(10), end: june(13) } });
		expect(submitted()).toEqual(['2024-06-10', '2024-06-13']);
		await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
		await vi.waitFor(() => expect(screen.getByTestId('trigger')).toHaveTextContent('Pick dates'));
		expect(changed).toHaveBeenCalledExactlyOnceWith(null);
		expect(submitted()).toEqual(['', '']);
	});

	it('clears a range of one day at a second press on it, and stays open', async () => {
		const { changed } = await picker('closeOnSelect');
		await open();
		await userEvent.click(dayOf(june(15)));
		await userEvent.click(dayOf(june(15)));
		await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith(null));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(screen.getByTestId('popup')).toBeInTheDocument();
	});

	it('moves one end of a complete range with a press, and closes with closeOnSelect', async () => {
		const { changed } = await picker('closeOnSelect [defaultValue]="stay"', {
			stay: { start: june(10), end: june(13) },
		});
		await open();
		await userEvent.click(dayOf(june(12)));
		await vi.waitFor(() => expect(changed).toHaveBeenCalledExactlyOnceWith({ start: june(10), end: june(12) }));
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
	});

	it.each([
		['no start and no end', { start: undefined, end: undefined }, 'Pick dates', ['', '']],
		['a start and an undefined end', { start: june(10), end: undefined }, 'Mon Jun 10 2024', ['2024-06-10', '']],
		['a start and no end key', { start: june(10) }, 'Mon Jun 10 2024', ['2024-06-10', '']],
		['only a start', { start: june(10), end: null }, 'Mon Jun 10 2024', ['2024-06-10', '']],
		[
			'only an end, the range of that day',
			{ start: null, end: june(13) },
			'Thu Jun 13 2024 - Thu Jun 13 2024',
			['2024-06-13', '2024-06-13'],
		],
		[
			'swapped ends',
			{ start: june(13), end: june(10) },
			'Thu Jun 13 2024 - Mon Jun 10 2024',
			['2024-06-13', '2024-06-10'],
		],
	])('shows and submits a value of the app with %s', async (_name, stay, text, days) => {
		const { changed } = await picker('[value]="stay"', { stay });
		expect(screen.getByTestId('trigger')).toHaveTextContent(text);
		expect(submitted()).toEqual(days);
		expect(changed).not.toHaveBeenCalled();
	});

	it('refuses typed ends outside min and max or disabled, and takes a disabled day between them', async () => {
		const { changed } = await picker('[min]="min" [max]="max" [dateDisabled]="closed"', {
			min: june(5),
			max: june(25),
			closed: june(17),
		});
		for (const text of ['04/06/2024 - 10/06/2024', '10/06/2024 - 26/06/2024', '10/06/2024 - 17/06/2024']) {
			await typed(text);
			expect(field()).toHaveAttribute('aria-invalid', 'true');
			expect(field()).toHaveValue(text);
		}
		expect(changed).not.toHaveBeenCalled();
		await typed('15/06/2024 - 20/06/2024');
		expect(changed).toHaveBeenCalledExactlyOnceWith({ start: june(15), end: june(20) });
	});

	it('closes at a second press on the only day when it is required, and keeps that day', async () => {
		const { changed } = await picker('closeOnSelect required [defaultValue]="stay"', {
			stay: { start: june(15), end: june(15) },
		});
		await open();
		await userEvent.click(dayOf(june(15)));
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
		expect(changed).not.toHaveBeenCalled();
		expect(submitted()).toEqual(['2024-06-15', '2024-06-15']);
	});

	it.each([
		['before the start', 8, { start: june(8), end: june(13) }],
		['on the last day', 13, { start: june(13), end: june(13) }],
	])('stays open with closeOnSelect after a press %s of a complete range', async (_name, day, stay) => {
		const { changed } = await picker('closeOnSelect [defaultValue]="stay"', {
			stay: { start: june(10), end: june(13) },
		});
		await open();
		await userEvent.click(dayOf(june(day)));
		await vi.waitFor(() => expect(changed).toHaveBeenCalledExactlyOnceWith(stay));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(screen.getByTestId('popup')).toBeInTheDocument();
	});

	it('blocks a native form while a required one is empty', async () => {
		await picker('required');
		const form = document.querySelector('form');
		expect(form?.checkValidity()).toBe(false);
		await typed('15/06/2024 - 20/06/2024');
		await vi.waitFor(() => expect(form?.checkValidity()).toBe(true));
	});

	it('keeps its range when a change is refused', async () => {
		const kept = vi.fn((details: { cancel(): void }): void => {
			details.cancel();
		});
		const { changed } = await picker('[defaultValue]="stay" (valueChangeDetails)="kept($event)"', {
			stay: { start: june(10), end: june(13) },
			kept,
		});
		await open();
		await userEvent.click(dayOf(june(20)));
		await vi.waitFor(() => expect(kept).toHaveBeenCalledOnce());
		expect(changed).not.toHaveBeenCalled();
		expect(submitted()).toEqual(['2024-06-10', '2024-06-13']);
		expect(screen.getByTestId('trigger')).toHaveTextContent('Mon Jun 10 2024 - Thu Jun 13 2024');
	});
});
