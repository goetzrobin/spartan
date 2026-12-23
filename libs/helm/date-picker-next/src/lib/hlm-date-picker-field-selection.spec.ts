import { screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { field, inputGroup, popup, shown } from './hlm-date-picker-host.test';

describe('the text field of HlmDatePicker', () => {
	const filled = () =>
		shown(
			`<button>Before</button>
			<hlm-date-picker [defaultValue]="day" [editFormat]="editFormat" [parse]="parse">${inputGroup()}${popup()}</hlm-date-picker>`,
			{ day: new Date(2024, 5, 20) },
		);

	it('replaces the date when a user tabs in and types', async () => {
		await filled();
		screen.getByRole('button', { name: 'Before' }).focus();
		await userEvent.tab();
		await vi.waitFor(() => expect(field()).toHaveValue('20/06/2024'));
		await userEvent.keyboard('1');
		expect(field()).toHaveValue('1');
	});

	it('keeps the caret when a user clicks in and types', async () => {
		await filled();
		await userEvent.click(field());
		await vi.waitFor(() => expect(field()).toHaveValue('20/06/2024'));
		expect(field().selectionStart).toBe(field().selectionEnd);
		await userEvent.keyboard('{End}1');
		expect(field()).toHaveValue('20/06/20241');
	});
});
