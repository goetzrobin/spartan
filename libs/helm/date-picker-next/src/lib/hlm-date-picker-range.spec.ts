import { screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { field, inputGroup, popup, shown } from './hlm-date-picker-host.test';

const june = (day: number): Date => new Date(2024, 5, day);
const dayNamed = (day: string): HTMLElement => {
	const found = Array.from(
		document.querySelectorAll<HTMLElement>('hlm-calendar [data-brn-calendar-day]:not([data-outside])'),
	).find((button) => button.textContent?.trim() === day);
	if (found === undefined) throw new Error(`the ${day}th is not shown`);
	return found;
};
async function picker(calendar: string, attributes = '') {
	const changed = vi.fn();
	await shown(
		`<hlm-date-picker mode="range" [editFormat]="editFormat" [parse]="parse" [dateDisabled]="closed"
			(valueChange)="changed($event)" ${attributes}>${inputGroup()}${popup(`[defaultFocusedDate]="start" ${calendar}`)}</hlm-date-picker>`,
		{ changed, closed: june(17), start: june(10) },
	);
	return changed;
}
const pressBoth = async (): Promise<void> => {
	await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
	await screen.findByTestId('calendar');
	await userEvent.click(dayNamed('15'));
	await userEvent.click(dayNamed('20'));
};

describe('a range over a disabled day', () => {
	it('is taken from two presses', async () => {
		const changed = await picker('');
		await pressBoth();
		await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith({ start: june(15), end: june(20) }));
	});

	it('is refused from two presses and from a text when the picker has excludeDisabled', async () => {
		const changed = await picker('', 'excludeDisabled');
		await pressBoth();
		await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith({ start: june(20), end: null }));
		await userEvent.keyboard('{Escape}');
		await vi.waitFor(() => expect(screen.queryByTestId('calendar')).toBeNull());
		await userEvent.click(field());
		await userEvent.fill(field(), '15/06/2024 - 20/06/2024');
		field().blur();
		await vi.waitFor(() => expect(field()).toHaveAttribute('data-rejected'));
		expect(changed).toHaveBeenLastCalledWith(null);
		await userEvent.click(field());
		await userEvent.fill(field(), '18/06/2024 - 20/06/2024');
		field().blur();
		await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith({ start: june(18), end: june(20) }));
	});
});

describe('a range picker whose calendar has resetOnSelect', () => {
	it('starts a new range at a press on a complete one', async () => {
		const changed = await picker('resetOnSelect');
		await pressBoth();
		await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith({ start: june(15), end: june(20) }));
		await userEvent.click(dayNamed('18'));
		await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith({ start: june(18), end: null }));
	});
});
