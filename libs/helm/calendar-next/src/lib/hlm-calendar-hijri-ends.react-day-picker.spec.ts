import { provideHijriDateAdapter } from '@spartan-ng/brain/date-time';
import { render, screen } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

interface Shown {
	readonly month: Date;
	readonly startMonth: Date | undefined;
	readonly endMonth: Date | undefined;
}

const show = (shown: Shown) =>
	render(
		`<hlm-calendar calendar="islamic-umalqura" locale="en-US" [month]="month" [today]="month" [startMonth]="startMonth" [endMonth]="endMonth" />`,
		{ imports: [...HlmCalendarImports], providers: [provideHijriDateAdapter()], componentProperties: shown },
	);

const caption = (): HTMLElement => screen.getByRole('grid');

describe('Hijri DayPicker at the ends of the table', () => {
	const min = new Date(1924, 7, 1);
	const max = new Date(2077, 10, 16);
	const previous = (): HTMLElement => screen.getByRole('button', { name: 'Go to the previous month' });
	const next = (): HTMLElement => screen.getByRole('button', { name: 'Go to the next month' });
	const expectFirstMonth = (): void => {
		expect(caption()).toHaveAccessibleName('Muharram 1343');
		expect(previous()).toHaveAttribute('aria-disabled', 'true');
		expect(next()).not.toHaveAttribute('aria-disabled', 'true');
	};
	const expectLastMonth = (): void => {
		expect(caption()).toHaveAccessibleName('Dhuʻl-Hijjah 1500');
		expect(next()).toHaveAttribute('aria-disabled', 'true');
		expect(previous()).not.toHaveAttribute('aria-disabled', 'true');
	};

	it('clamps an out-of-range month before the minimum and disables previous navigation [rdp-833]', async () => {
		await show({ month: new Date(1900, 0, 1), startMonth: undefined, endMonth: undefined });
		expectFirstMonth();
	});

	it('clamps an out-of-range month after the maximum and disables next navigation [rdp-834]', async () => {
		await show({ month: new Date(2100, 0, 1), startMonth: undefined, endMonth: undefined });
		expectLastMonth();
	});

	it('bounds navigation by default at the minimum converter month [rdp-835]', async () => {
		await show({ month: min, startMonth: undefined, endMonth: undefined });
		expectFirstMonth();
	});

	it('bounds navigation by default at the maximum converter month [rdp-836]', async () => {
		await show({ month: max, startMonth: undefined, endMonth: undefined });
		expectLastMonth();
	});

	it('clamps startMonth below range [rdp-837]', async () => {
		await show({ month: min, startMonth: new Date(1900, 0, 1), endMonth: undefined });
		expectFirstMonth();
	});

	it('clamps endMonth above range [rdp-838]', async () => {
		await show({ month: max, endMonth: new Date(2100, 0, 1), startMonth: undefined });
		expectLastMonth();
	});

	it.each([
		['first', min],
		['last', max],
	])('shows each day of the %s month once and no day outside the table', async (_, month) => {
		await show({ month, startMonth: undefined, endMonth: undefined });
		const labels = [...document.querySelectorAll('button[data-brn-calendar-day]')].map((day) =>
			day.getAttribute('aria-label'),
		);
		const inMonth = [...document.querySelectorAll('button[data-brn-calendar-day]:not([data-outside])')].map((day) =>
			day.textContent?.trim(),
		);
		expect(document.querySelectorAll('[data-brn-calendar-day^="beyond-"]')).toHaveLength(0);
		expect(new Set(labels).size).toBe(labels.length);
		expect(inMonth).toEqual(Array.from({ length: 30 }, (_day, index) => `${index + 1}`));
		expect(document.querySelector('button[data-today]')).toHaveAttribute('tabindex', '0');
	});
});
