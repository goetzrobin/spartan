import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import type { BrnCalendarValue } from '@spartan-ng/brain/calendar-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { HlmCalendarImports } from '../index';

const LABEL = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });

function padded(value: number): string {
	return String(value).padStart(2, '0');
}

function formatted(date: Date): string {
	return `${padded(date.getMonth() + 1)}/${padded(date.getDate())}/${date.getFullYear()}`;
}

function parsed(text: string): Date | null {
	const parts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
	if (parts === null) return null;
	const date = new Date(Number(parts[3]), Number(parts[1]) - 1, Number(parts[2]));
	return formatted(date) === text ? date : null;
}

@Component({
	selector: 'hlm-test-input',
	imports: [HlmCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label for="date">Date:</label>
		<input id="date" type="text" placeholder="MM/dd/yyyy" [value]="text()" (input)="_typed($event)" />
		<hlm-calendar
			mode="single"
			[month]="month()"
			[value]="selected()"
			(monthChange)="month.set($event)"
			(valueChange)="_picked($event)"
		/>
		<p>{{ _footer() }}</p>
	`,
})
class HlmTestInput {
	public readonly month = signal(new Date(2024, 2, 10));
	public readonly selected = signal<Date | null>(null);
	public readonly text = signal('');
	protected readonly _footer = computed(() => `Selected: ${this.selected()?.toDateString()}`);

	protected _typed(event: Event): void {
		if (!(event.target instanceof HTMLInputElement)) return;
		this.text.set(event.target.value);
		const date = parsed(event.target.value);
		this.selected.set(date);
		if (date !== null) this.month.set(date);
	}

	protected _picked(value: BrnCalendarValue<Date>): void {
		const date = value instanceof Date ? value : null;
		this.selected.set(date);
		this.text.set(date === null ? '' : formatted(date));
		if (date !== null) this.month.set(date);
	}
}

const testDate = new Date(2022, 11, 31);
const textbox = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('textbox', { name: 'Date:' });
const selectedCells = (): HTMLElement[] => screen.queryAllByRole('gridcell', { selected: true });

async function typed(text: string): Promise<void> {
	await render(HlmTestInput);
	await userEvent.type(textbox(), text);
	expect(textbox()).toHaveValue(text);
}

describe('HlmCalendar with a text field (react-day-picker Input example)', () => {
	it('updates the calendar when a date is typed in [rdp-502]', async () => {
		await typed(formatted(testDate));
		expect(await screen.findByText(`Selected: ${testDate.toDateString()}`)).toBeInTheDocument();
		expect(selectedCells()).toHaveLength(1);
		expect(selectedCells()[0]).toHaveTextContent('31');
	});

	it('updates the input when a day is picked from the calendar [rdp-503]', async () => {
		await typed(formatted(testDate));
		expect(selectedCells()[0]).toHaveTextContent('31');
		const picked = new Date(2022, 11, 9);
		fireEvent.click(
			await screen.findByRole('button', { name: new RegExp(`^(Today, )?${LABEL.format(picked)}(, selected)?$`) }),
		);
		expect(await screen.findByText(`Selected: ${picked.toDateString()}`)).toBeInTheDocument();
		expect(textbox()).toHaveValue('12/09/2022');
		expect(selectedCells()).toHaveLength(1);
		expect(selectedCells()[0]).toHaveTextContent('9');
	});

	it('clears the selected days when an invalid date is entered [rdp-504]', async () => {
		await typed(formatted(testDate));
		expect(selectedCells()).toHaveLength(1);
		await userEvent.fill(textbox(), 'invalid date');
		await vi.waitFor(() => expect(selectedCells()).toHaveLength(0));
	});

	it('updates the month when a date is typed in [rdp-505]', async () => {
		await typed(formatted(testDate));
		expect(await screen.findByRole('grid', { name: 'December 2022' })).toBeInTheDocument();
	});

	it('reset the selected date when the field is emptied [rdp-506]', async () => {
		await typed(formatted(testDate));
		expect(selectedCells()).toHaveLength(1);
		await userEvent.clear(textbox());
		await vi.waitFor(() => expect(selectedCells()).toHaveLength(0));
	});
});
