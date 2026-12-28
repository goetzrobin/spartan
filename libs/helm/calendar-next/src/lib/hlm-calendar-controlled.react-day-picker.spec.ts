import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

const LABEL = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

const grid = (): HTMLElement => screen.getByRole('grid');
const dateButton = (date: Date): HTMLButtonElement =>
	screen.getByRole<HTMLButtonElement>('button', { name: new RegExp(`^(Today, )?${LABEL.format(date)}(, selected)?$`) });
const sameMonth = (a: Date, b: Date): boolean => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

@Component({
	selector: 'hlm-test-controlled',
	imports: [HlmCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-calendar [today]="today" [month]="month()" (monthChange)="month.set($event)" />
		<button type="button" [disabled]="_atToday()" (click)="month.set(today)">Go to Today</button>
	`,
})
class HlmTestControlled {
	public readonly today = new Date(2022, 5, 10);
	public readonly month = signal(new Date(2022, 6, 10));
	protected readonly _atToday = computed(() => sameMonth(this.today, this.month()));
}

const march = new Date(2026, 2, 15);
const november = new Date(2026, 10, 15);

@Component({
	selector: 'hlm-test-controlled-month-focus',
	imports: [HlmCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<fieldset (keydown)="_keyed($event)">
			<hlm-calendar
				mode="single"
				[today]="today"
				[month]="month()"
				[value]="selected()"
				(monthChange)="month.set($event)"
				(valueChange)="_selected($event)"
			/>
			<button type="button" (click)="jump()">Jump to {{ _target() }}</button>
		</fieldset>
	`,
})
class HlmTestControlledMonthFocus {
	public readonly today = new Date(2026, 0, 5);
	public readonly month = signal(march);
	public readonly selected = signal<Date | null>(march);
	protected readonly _target = computed(() => (sameMonth(this.month(), march) ? 'November' : 'March'));

	public jump(): void {
		const next = sameMonth(this.month(), march) ? november : march;
		this.month.set(next);
		this.selected.set(next);
	}

	protected _keyed(event: KeyboardEvent): void {
		if (event.key.toLowerCase() === 'j') this.jump();
	}

	protected _selected(value: unknown): void {
		this.selected.set(value instanceof Date ? value : null);
	}
}

@Component({
	selector: 'hlm-test-invalid-month',
	imports: [HlmCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-calendar
			captionLayout="dropdown"
			[today]="today"
			[month]="month()"
			[min]="start"
			[max]="end"
			(monthChange)="month.set($event)"
		/>
	`,
})
class HlmTestInvalidMonth {
	public readonly today = new Date(2024, 0, 5);
	public readonly month = signal(new Date(2024, 5));
	public readonly start = new Date(2024, 6, 1);
	public readonly end = new Date(2024, 9, 31);
}

describe('HlmCalendar (react-day-picker controlled month examples)', () => {
	describe('Controlled: when the "Today" button is clicked', () => {
		const todayButton = (): HTMLElement => screen.getByRole('button', { name: 'Go to Today' });
		const clicked = async (): Promise<void> => {
			await render(HlmTestControlled);
			expect(grid()).toHaveAccessibleName('July 2022');
			fireEvent.click(todayButton());
			await screen.findByRole('grid', { name: 'June 2022' });
		};

		it('the button should be disabled [rdp-420]', async () => {
			await clicked();
			expect(todayButton()).toBeDisabled();
		});

		it('should display the current month [rdp-421]', async () => {
			await clicked();
			expect(grid()).toHaveAccessibleName('June 2022');
		});

		it('follows the next button, because the month it asks for is written back', async () => {
			await render(HlmTestControlled);
			fireEvent.click(screen.getByRole('button', { name: 'Go to the next month' }));
			expect(await screen.findByRole('grid', { name: 'August 2022' })).toBeInTheDocument();
		});
	});

	describe('ControlledMonthFocus: when J changes the month while a day is focused', () => {
		const jumped = async (): Promise<void> => {
			await render(HlmTestControlledMonthFocus);
			dateButton(march).focus();
			fireEvent.keyDown(dateButton(march), { key: 'j' });
			await screen.findByRole('grid', { name: 'November 2026' });
		};

		it('displays the new month [rdp-422]', async () => {
			await jumped();
			expect(grid()).toHaveAccessibleName('November 2026');
		});

		it('focuses the selected day in the new month [rdp-423]', async () => {
			await jumped();
			await vi.waitFor(() => expect(document.activeElement).toBe(dateButton(november)));
		});
	});

	describe('ControlledMonthFocus: when the external button changes the month', () => {
		const jumpButton = (): HTMLButtonElement => screen.getByRole<HTMLButtonElement>('button', { name: /^Jump to/ });
		const jumped = async (): Promise<HTMLButtonElement> => {
			await render(HlmTestControlledMonthFocus);
			const button = jumpButton();
			button.focus();
			fireEvent.click(button);
			await screen.findByRole('grid', { name: 'November 2026' });
			return button;
		};

		it('displays the new month [rdp-424]', async () => {
			await jumped();
			expect(grid()).toHaveAccessibleName('November 2026');
		});

		it('keeps focus on the external button [rdp-425]', async () => {
			const button = await jumped();
			await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
			expect(document.activeElement).toBe(button);
			expect(button).toHaveTextContent('Jump to March');
		});
	});

	describe('InvalidMonth', () => {
		it('should display calendar in a valid month when month prop is invalid [rdp-507]', async () => {
			await render(HlmTestInvalidMonth);
			expect(grid()).toHaveAccessibleName('July 2024');
		});
	});
});
