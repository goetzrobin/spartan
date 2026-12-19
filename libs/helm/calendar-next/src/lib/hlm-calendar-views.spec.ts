import type { Provider } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmCalendarImports, type HlmCalendarLabels, provideHlmCalendarConfig } from '../index';

const imports = [...HlmCalendarImports];
const start = new Date(2026, 5, 15);

type View = 'months' | 'years';

const previous = (): HTMLElement => {
	const found = document.querySelector<HTMLElement>('[brnCalendarPreviousMonth]');
	if (found === null) throw new Error('no previous button');
	return found;
};
const next = (): HTMLElement => {
	const found = document.querySelector<HTMLElement>('[brnCalendarNextMonth]');
	if (found === null) throw new Error('no next button');
	return found;
};
const trigger = (): HTMLButtonElement => {
	const found = document.querySelector<HTMLButtonElement>('[brnCalendarViewTrigger]');
	if (found === null) throw new Error('no view trigger');
	return found;
};
const cells = (): HTMLButtonElement[] =>
	Array.from(document.querySelectorAll<HTMLButtonElement>('[data-brn-calendar-cell]'));

function cell(label: string): HTMLButtonElement {
	const found = cells().find((button) => button.textContent?.trim() === label);
	if (found === undefined) throw new Error(`no cell ${label}`);
	return found;
}

async function setup(view: View, providers: Provider[] = [], labels?: Partial<HlmCalendarLabels>) {
	const rendered = await render(
		`<hlm-calendar captionLayout="views" [defaultFocusedDate]="start" [today]="start" [labels]="labels" />`,
		{ imports, providers, componentProperties: { start, labels } },
	);
	const toYears = async (): Promise<void> => {
		fireEvent.click(trigger());
		await screen.findByText('2016 – 2027');
	};
	const toMonths = async (): Promise<void> => {
		fireEvent.click(cell('2026'));
		await screen.findByText('Jun');
	};
	await toYears();
	if (view === 'months') await toMonths();
	return { ...rendered, toYears, toMonths };
}

const french = provideHlmCalendarConfig({
	previousYearLabel: 'Année précédente',
	nextYearLabel: 'Année suivante',
	previousYearsLabel: 'Années précédentes',
	nextYearsLabel: 'Années suivantes',
});

describe('HlmCalendar (the year and the month view of captionLayout="views")', () => {
	describe('default labels', () => {
		it('should use the default English labels in the year view [old-cal-32]', async () => {
			await setup('years');
			expect(previous()).toHaveAttribute('aria-label', 'Go to the previous years');
			expect(next()).toHaveAttribute('aria-label', 'Go to the next years');
		});

		it('should use the default English labels in the month view [old-cal-33]', async () => {
			await setup('months');
			expect(previous()).toHaveAttribute('aria-label', 'Go to the previous year');
			expect(next()).toHaveAttribute('aria-label', 'Go to the next year');
		});

		it('should keep the default labels when only other i18n keys are provided [old-cal-34]', async () => {
			await setup('months', [
				provideHlmCalendarConfig({ previousMonthLabel: 'Mois précédent', nextMonthLabel: 'Mois suivant' }),
			]);
			expect(previous()).toHaveAttribute('aria-label', 'Go to the previous year');
			expect(next()).toHaveAttribute('aria-label', 'Go to the next year');
		});
	});

	describe('translated labels', () => {
		it('should use the translated labels in the year view [old-cal-35]', async () => {
			await setup('years', [french]);
			expect(previous()).toHaveAttribute('aria-label', 'Années précédentes');
			expect(next()).toHaveAttribute('aria-label', 'Années suivantes');
		});

		it('should use the translated labels in the month view [old-cal-36]', async () => {
			await setup('months', [french]);
			expect(previous()).toHaveAttribute('aria-label', 'Année précédente');
			expect(next()).toHaveAttribute('aria-label', 'Année suivante');
		});

		it('should translate a single label key and keep the defaults for the others [old-cal-37]', async () => {
			await setup('months', [provideHlmCalendarConfig({ nextYearLabel: 'Année suivante' })]);
			expect(previous()).toHaveAttribute('aria-label', 'Go to the previous year');
			expect(next()).toHaveAttribute('aria-label', 'Année suivante');
		});

		it('should update the labels when the view changes [old-cal-38]', async () => {
			const { toMonths, toYears } = await setup('years', [french]);
			await toMonths();
			expect(previous()).toHaveAttribute('aria-label', 'Année précédente');
			expect(next()).toHaveAttribute('aria-label', 'Année suivante');
			await toYears();
			expect(previous()).toHaveAttribute('aria-label', 'Années précédentes');
			expect(next()).toHaveAttribute('aria-label', 'Années suivantes');
		});

		it('should update the labels when the language changes at runtime [old-cal-39]', async () => {
			const { rerender } = await setup('years');
			expect(previous()).toHaveAttribute('aria-label', 'Go to the previous years');
			expect(next()).toHaveAttribute('aria-label', 'Go to the next years');
			await rerender({
				componentProperties: {
					start,
					labels: { previousYearsLabel: 'Années précédentes', nextYearsLabel: 'Années suivantes' },
				},
				partialUpdate: true,
			});
			expect(previous()).toHaveAttribute('aria-label', 'Années précédentes');
			expect(next()).toHaveAttribute('aria-label', 'Années suivantes');
		});
	});

	describe('the views', () => {
		it('names the buttons by the month in the days view and shows the caption as the trigger', async () => {
			await render(`<hlm-calendar captionLayout="views" [defaultFocusedDate]="start" />`, {
				imports,
				componentProperties: { start },
			});
			expect(previous()).toHaveAttribute('aria-label', 'Go to the previous month');
			expect(next()).toHaveAttribute('aria-label', 'Go to the next month');
			expect(trigger()).toHaveTextContent('June 2026');
			expect(trigger()).toHaveClass('h-(--cell-size)', 'py-0', 'select-none');
			expect(document.querySelector('table')).toHaveAttribute('aria-labelledby', trigger().id);
			expect(cells()).toHaveLength(0);
		});

		it('replaces the day grid by twelve years, then by the twelve months of the picked year', async () => {
			const { toMonths } = await setup('years');
			expect(document.querySelectorAll('table')).toHaveLength(0);
			expect(cells().map((button) => button.textContent?.trim())).toEqual(
				Array.from({ length: 12 }, (_, index) => String(2016 + index)),
			);
			expect(trigger()).toBeDisabled();
			expect(cell('2026')).toHaveAttribute('data-selected', '');
			expect(cell('2026')).toHaveClass('data-selected:bg-primary', 'data-today:bg-muted', 'h-(--cell-size)');
			await toMonths();
			expect(trigger()).toHaveTextContent('2026');
			expect(trigger()).toBeEnabled();
			expect(cells().map((button) => button.textContent?.trim())).toEqual([
				...['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
				...['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
			]);
		});

		it('shows the days of the picked month again and reports the month', async () => {
			const monthChanged = vi.fn();
			await render(
				`<hlm-calendar captionLayout="views" [defaultFocusedDate]="start" (monthChange)="monthChanged($event)" />`,
				{ imports, componentProperties: { start, monthChanged } },
			);
			fireEvent.click(trigger());
			await screen.findByText('2016 – 2027');
			fireEvent.click(cell('2024'));
			await screen.findByText('Feb');
			fireEvent.click(cell('Feb'));
			await screen.findByText('February 2024');
			expect(document.querySelectorAll('table')).toHaveLength(1);
			expect(monthChanged).toHaveBeenCalledWith(new Date(2024, 1, 1));
			expect(previous()).toHaveAttribute('aria-label', 'Go to the previous month');
		});
	});
});
