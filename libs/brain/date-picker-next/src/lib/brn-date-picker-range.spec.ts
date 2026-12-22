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
		expect(changed).toHaveBeenCalledOnce();
		expect(submitted().filter((day) => day !== '')).toEqual([]);
	});

	it('clears both ends', async () => {
		await picker('[defaultValue]="stay"', { stay: { start: june(10), end: june(13) } });
		expect(submitted()).toEqual(['2024-06-10', '2024-06-13']);
		await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
		await vi.waitFor(() => expect(screen.getByTestId('trigger')).toHaveTextContent('Pick dates'));
		expect(submitted().filter((day) => day !== '')).toEqual([]);
	});
});
