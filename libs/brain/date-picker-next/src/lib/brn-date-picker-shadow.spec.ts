import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { at, datePickerImports } from './brn-date-picker-host.test';

describe('a date picker whose popup has its calendar in a shadow root', () => {
	it('keeps the focus on the trigger after a pick of a day of the next month with closeOnSelect', async () => {
		const view = await render(
			`<div brnDatePicker closeOnSelect>
				<button brnDatePickerTrigger data-testid="trigger"><brn-date-picker-value /></button>
				<brn-test-date-popup />
			</div>`,
			{ imports: datePickerImports },
		);
		await view.fixture.whenStable();
		await userEvent.click(screen.getByTestId('trigger'));
		const popup = await screen.findByTestId('popup');
		const shadow = popup.appendChild(document.createElement('div')).attachShadow({ mode: 'open' });
		const calendar = shadow.appendChild(screen.getByTestId('calendar'));
		const day = calendar.querySelector<HTMLElement>(`[aria-label="${at(2024, 7, 1).toDateString()}"]`);
		if (day === null) throw new Error('the day is not shown');
		day.focus();
		await userEvent.keyboard('{Enter}');
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		expect(screen.getByTestId('trigger')).toHaveTextContent('Mon Jul 01 2024');
		expect(screen.getByTestId('trigger')).toHaveFocus();
	});
});
