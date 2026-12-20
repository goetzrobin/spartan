import { render, screen } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

const imports = [...HlmCalendarImports];
const today = new Date(2024, 1, 4);

const calendar = (): HTMLElement => screen.getByTestId('calendar');
const nav = (): HTMLElement => screen.getByRole('navigation');
const previousButton = (): HTMLElement => screen.getByRole('button', { name: 'Go to the previous month' });
const nextButton = (): HTMLElement => screen.getByRole('button', { name: 'Go to the next month' });

describe('HlmCalendar (react-day-picker DayPicker: when navLayout is set)', () => {
	describe('when navLayout is not set', () => {
		it('does not render a navigation layout data attribute [rdp-51]', async () => {
			await render(`<hlm-calendar data-testid="calendar" [today]="today" />`, {
				imports,
				componentProperties: { today },
			});
			expect(calendar()).not.toHaveAttribute('data-nav-layout');
		});
	});

	describe("when navLayout is set to 'around'", () => {
		const around = () =>
			render(`<hlm-calendar data-testid="calendar" navLayout="around" [today]="today" />`, {
				imports,
				componentProperties: { today },
			});

		it("renders navigation layout as 'around' [rdp-53]", async () => {
			await around();
			expect(calendar()).toHaveAttribute('data-nav-layout', 'around');
		});

		it('render the "previous" button before the month caption [rdp-54]', async () => {
			await around();
			expect(previousButton().nextElementSibling).toHaveTextContent('February 2024');
		});

		it('render the "next" button before the month caption [rdp-55]', async () => {
			await around();
			expect(nextButton().previousElementSibling).toHaveTextContent('February 2024');
		});

		it('puts the previous button in the first month and the next button in the last one', async () => {
			await render(`<hlm-calendar navLayout="around" numberOfMonths="2" [today]="today" />`, {
				imports,
				componentProperties: { today },
			});
			expect(screen.queryByRole('navigation')).toBeNull();
			expect(previousButton().nextElementSibling).toHaveTextContent('February 2024');
			expect(nextButton().previousElementSibling).toHaveTextContent('March 2024');
			expect(screen.getAllByRole('button', { name: /Go to the (previous|next) month/ })).toHaveLength(2);
		});
	});

	describe("when navLayout is set to 'after'", () => {
		const after = () =>
			render(`<hlm-calendar data-testid="calendar" navLayout="after" [today]="today" />`, {
				imports,
				componentProperties: { today },
			});

		it("renders navigation layout as 'after' [rdp-56]", async () => {
			await after();
			expect(calendar()).toHaveAttribute('data-nav-layout', 'after');
		});

		it('render the navigation after the month caption [rdp-57]', async () => {
			await after();
			expect(nav().previousElementSibling).toHaveTextContent('February 2024');
			expect(nav()).toContainElement(previousButton());
			expect(nav()).toContainElement(nextButton());
		});
	});
});
