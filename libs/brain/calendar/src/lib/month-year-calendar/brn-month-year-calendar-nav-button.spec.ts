import { ChangeDetectionStrategy, Component, input, type Provider } from '@angular/core';
import { render } from '@testing-library/angular';
import { BrnCalendarI18nToken, provideBrnCalendarI18n } from '../i18n/calendar-i18n';
import { BrnMonthYearCalendar } from './brn-month-year-calendar';
import { BrnMonthYearCalendarNextButton } from './brn-month-year-calendar-next-button';
import { BrnMonthYearCalendarPreviousButton } from './brn-month-year-calendar-previous-button';
import type { BrnMonthYearCalendarView } from './brn-month-year-calendar.token';

@Component({
	imports: [BrnMonthYearCalendar, BrnMonthYearCalendarPreviousButton, BrnMonthYearCalendarNextButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMonthYearCalendar [view]="view()">
			<button brnMonthYearCalendarPreviousButton data-testid="previous">‹</button>
			<button brnMonthYearCalendarNextButton data-testid="next">›</button>
		</div>
	`,
})
class MonthYearCalendarHost {
	public readonly view = input<BrnMonthYearCalendarView>('year');
}

async function setup(view: BrnMonthYearCalendarView, providers: Provider[] = []) {
	const { getByTestId, fixture } = await render(MonthYearCalendarHost, {
		inputs: { view },
		providers,
	});
	return { previous: getByTestId('previous'), next: getByTestId('next'), fixture };
}

describe('BrnMonthYearCalendar navigation buttons', () => {
	describe('default labels', () => {
		it('should use the default English labels in the year view [ng-dp-30]', async () => {
			const { previous, next } = await setup('year');

			expect(previous).toHaveAttribute('aria-label', 'Go to the previous years');
			expect(next).toHaveAttribute('aria-label', 'Go to the next years');
		});

		it('should use the default English labels in the month view [ng-dp-30]', async () => {
			const { previous, next } = await setup('month');

			expect(previous).toHaveAttribute('aria-label', 'Go to the previous year');
			expect(next).toHaveAttribute('aria-label', 'Go to the next year');
		});

		it('should keep the default labels when only other i18n keys are provided [ng-dp-30]', async () => {
			const { previous, next } = await setup('month', [
				provideBrnCalendarI18n({ labelPrevious: () => 'Mois précédent', labelNext: () => 'Mois suivant' }),
			]);

			expect(previous).toHaveAttribute('aria-label', 'Go to the previous year');
			expect(next).toHaveAttribute('aria-label', 'Go to the next year');
		});
	});

	describe('translated labels', () => {
		const frenchI18n = provideBrnCalendarI18n({
			labelPreviousYear: () => 'Année précédente',
			labelNextYear: () => 'Année suivante',
			labelPreviousYears: () => 'Années précédentes',
			labelNextYears: () => 'Années suivantes',
		});

		it('should use the translated labels in the year view [ng-dp-30]', async () => {
			const { previous, next } = await setup('year', [frenchI18n]);

			expect(previous).toHaveAttribute('aria-label', 'Années précédentes');
			expect(next).toHaveAttribute('aria-label', 'Années suivantes');
		});

		it('should use the translated labels in the month view [ng-dp-30]', async () => {
			const { previous, next } = await setup('month', [frenchI18n]);

			expect(previous).toHaveAttribute('aria-label', 'Année précédente');
			expect(next).toHaveAttribute('aria-label', 'Année suivante');
		});

		it('should translate a single label key and keep the defaults for the others [ng-dp-30]', async () => {
			const { previous, next } = await setup('month', [
				provideBrnCalendarI18n({ labelNextYear: () => 'Année suivante' }),
			]);

			expect(previous).toHaveAttribute('aria-label', 'Go to the previous year');
			expect(next).toHaveAttribute('aria-label', 'Année suivante');
		});

		it('should update the labels when the view changes [ng-dp-30]', async () => {
			const { previous, next, fixture } = await setup('year', [frenchI18n]);

			fixture.componentRef.setInput('view', 'month');
			fixture.detectChanges();

			expect(previous).toHaveAttribute('aria-label', 'Année précédente');
			expect(next).toHaveAttribute('aria-label', 'Année suivante');

			fixture.componentRef.setInput('view', 'year');
			fixture.detectChanges();

			expect(previous).toHaveAttribute('aria-label', 'Années précédentes');
			expect(next).toHaveAttribute('aria-label', 'Années suivantes');
		});

		it('should update the labels when the language changes at runtime [ng-dp-30]', async () => {
			const { previous, next, fixture } = await setup('year', [provideBrnCalendarI18n()]);

			expect(previous).toHaveAttribute('aria-label', 'Go to the previous years');
			expect(next).toHaveAttribute('aria-label', 'Go to the next years');

			fixture.debugElement.injector.get(BrnCalendarI18nToken).use({
				labelPreviousYears: () => 'Années précédentes',
				labelNextYears: () => 'Années suivantes',
			});
			fixture.detectChanges();

			expect(previous).toHaveAttribute('aria-label', 'Années précédentes');
			expect(next).toHaveAttribute('aria-label', 'Années suivantes');
		});
	});
});
