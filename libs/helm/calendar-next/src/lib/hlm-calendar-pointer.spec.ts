import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { HlmCalendarImports } from '../index';

const today = new Date(2026, 5, 15);

async function calendar(numberOfMonths: number) {
	const picked = vi.fn();
	await render(
		`<hlm-calendar [numberOfMonths]="numberOfMonths" [defaultFocusedDate]="today" [today]="today" (valueChange)="picked($event)" />`,
		{ imports: [...HlmCalendarImports], componentProperties: { numberOfMonths, today, picked } },
	);
	return picked;
}

describe('a mouse press on a day outside the shown month', () => {
	it.each([
		{ months: 1, name: 'Saturday, July 4, 2026', day: new Date(2026, 6, 4) },
		{ months: 1, name: 'Sunday, May 31, 2026', day: new Date(2026, 4, 31) },
		{ months: 2, name: 'Saturday, August 1, 2026', day: new Date(2026, 7, 1) },
		{ months: 2, name: 'Saturday, July 4, 2026', day: new Date(2026, 6, 4) },
	])('selects the day with $months months shown: $name', async ({ months, name, day }) => {
		const picked = await calendar(months);
		const [first] = screen.getAllByRole('button', { name });
		if (first === undefined) throw new Error(`${name} is not shown`);
		expect(first).toHaveAttribute('data-outside');
		await userEvent.click(first, { delay: 100 });
		expect(picked).toHaveBeenCalledExactlyOnceWith(day);
		await vi.waitFor(() => {
			expect(document.activeElement).toHaveAttribute('aria-label', expect.stringContaining(name));
		});
	});

	it('selects the day when the parent holds the month and grants it', async () => {
		const picked = vi.fn();
		await render(
			`<hlm-calendar [month]="month()" [today]="today" (monthChange)="month.set($event)" (valueChange)="picked($event)" />`,
			{ imports: [...HlmCalendarImports], componentProperties: { month: signal(today), today, picked } },
		);
		await userEvent.click(screen.getByRole('button', { name: 'Saturday, July 4, 2026' }), { delay: 100 });
		expect(picked).toHaveBeenCalledExactlyOnceWith(new Date(2026, 6, 4));
		await screen.findByRole('grid', { name: 'July 2026' });
		await vi.waitFor(() => expect(screen.getByRole('button', { name: /^Saturday, July 4, 2026/ })).toHaveFocus());
	});

	it('selects the day with Enter when the press on it was not finished, and keeps focus on it', async () => {
		const picked = await calendar(1);
		const first = screen.getByRole('button', { name: 'Wednesday, July 1, 2026' });
		first.focus();
		await screen.findByRole('grid', { name: 'June 2026' });
		await userEvent.keyboard('{Enter}');
		expect(picked).toHaveBeenCalledExactlyOnceWith(new Date(2026, 6, 1));
		await screen.findByRole('grid', { name: 'July 2026' });
		await vi.waitFor(() => expect(screen.getByRole('button', { name: /^Wednesday, July 1, 2026/ })).toHaveFocus());
	});

	it.each([
		{ asked: 'August 2026', month: new Date(2026, 7, 1), day: 'Saturday, August 15, 2026' },
		{ asked: 'July 2026', month: new Date(2026, 6, 1), day: 'Saturday, July 4, 2026' },
	])(
		'keeps focus on a day when the parent shows $asked before the press is finished',
		async ({ asked, month, day }) => {
			const shown = signal(today);
			await render(`<hlm-calendar [month]="shown()" [today]="today" />`, {
				imports: [...HlmCalendarImports],
				componentProperties: { shown, today },
			});
			screen.getByRole('button', { name: 'Saturday, July 4, 2026' }).focus();
			shown.set(month);
			await screen.findByRole('grid', { name: asked });
			await vi.waitFor(() => expect(screen.getByRole('button', { name: day })).toHaveFocus());
		},
	);
});
