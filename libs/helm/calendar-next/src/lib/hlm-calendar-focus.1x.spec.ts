import { render, screen } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

const imports = [...HlmCalendarImports];
const start = new Date(2026, 5, 15);

type Mode = 'single' | 'range' | 'multiple';

async function openFromFocusedInput(mode: Mode): Promise<HTMLInputElement> {
	const rendered = await render(
		`<input data-testid="input" />
		@if (open) {
			<hlm-calendar captionLayout="dropdown" [mode]="mode" [defaultFocusedDate]="start" [today]="start" />
		}`,
		{ imports, componentProperties: { open: false, mode, start } },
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
			expect(screen.getByRole('combobox', { name: 'Choose the month' })).toBeInTheDocument();
			await new Promise((resolve) => setTimeout(resolve));
			expect(document.activeElement).toBe(input);
		});
	},
);
