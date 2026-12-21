import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

const imports = [...HlmCalendarImports];
const start = new Date(2026, 5, 15);

type Mode = 'single' | 'range' | 'multiple';

async function openFromFocusedInput(mode: Mode, focus?: 'day'): Promise<HTMLInputElement> {
	const rendered = await render(
		`<input data-testid="input" />
		@if (open) {
			<hlm-calendar captionLayout="dropdown" [mode]="mode" [defaultFocusedDate]="start" [today]="start" [monthPickFocus]="focus" />
		}`,
		{ imports, componentProperties: { open: false, mode, start, focus } },
	);
	const input = screen.getByTestId<HTMLInputElement>('input');
	input.focus();
	await rendered.rerender({ componentProperties: { open: true, mode, start }, partialUpdate: true });
	await screen.findByRole('grid', { name: 'June 2026' });
	return input;
}

describe.each<Mode>(['single', 'range', 'multiple'])(
	'calendar (%s) with dropdown caption opened from an input',
	(mode) => {
		it('keeps focus on the input that opened the popover [old-cal-48]', async () => {
			const input = await openFromFocusedInput(mode);
			expect(screen.getByRole('combobox', { name: 'Choose the Month' })).toBeInTheDocument();
			await new Promise((resolve) => setTimeout(resolve));
			expect(document.activeElement).toBe(input);
		});

		it('still updates the focused date when a month or year is picked, with monthPickFocus day [old-cal-49]', async () => {
			await openFromFocusedInput(mode, 'day');
			fireEvent.change(screen.getByRole('combobox', { name: 'Choose the Month' }), { target: { value: '2' } });
			await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Sunday, March 15, 2026' })).toHaveFocus());
			fireEvent.change(screen.getByRole('combobox', { name: 'Choose the Year' }), { target: { value: '2024' } });
			await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Friday, March 15, 2024' })).toHaveFocus());
		});

		it('leaves focus on the select by default, as react-day-picker', async () => {
			await openFromFocusedInput(mode);
			const months = screen.getByRole('combobox', { name: 'Choose the Month' });
			months.focus();
			fireEvent.change(months, { target: { value: '2' } });
			const day = await screen.findByRole('button', { name: 'Sunday, March 15, 2026' });
			await vi.waitFor(() => expect(day).toHaveAttribute('tabindex', '0'));
			await new Promise((resolve) => setTimeout(resolve));
			expect(document.activeElement).toBe(months);
		});
	},
);

describe('focus on the selects of the caption, by default', () => {
	it('stays on the year select when a year is picked', async () => {
		await openFromFocusedInput('single');
		const years = screen.getByRole('combobox', { name: 'Choose the Year' });
		years.focus();
		fireEvent.change(years, { target: { value: '2024' } });
		await screen.findByRole('grid', { name: 'June 2024' });
		expect(years).toHaveFocus();
	});

	it('stays on the month select of the second month when a month is picked there', async () => {
		await render(
			`<hlm-calendar captionLayout="dropdown" [numberOfMonths]="2" [defaultFocusedDate]="start" [today]="start" />`,
			{ imports, componentProperties: { start } },
		);
		const second = screen.getAllByRole('combobox', { name: 'Choose the Month' })[1];
		if (second === undefined) throw new Error('the second month has no select');
		second.focus();
		fireEvent.change(second, { target: { value: '9' } });
		await screen.findByRole('grid', { name: 'October 2026' });
		expect(second).toHaveFocus();
	});
});
