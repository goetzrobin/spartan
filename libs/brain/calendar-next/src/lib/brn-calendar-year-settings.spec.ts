import { render, screen } from '@testing-library/angular';
import { BrnCalendarImports, provideBrnCalendarConfig, type BrnCalendarConfig } from '../index';

const TODAY = new Date(2025, 4, 15);

async function years(
	attributes: string,
	config: Partial<BrnCalendarConfig> = {},
	months: { readonly startMonth?: Date; readonly endMonth?: Date } = {},
): Promise<readonly string[]> {
	await render(
		`<div brnCalendarRoot [today]="today" [startMonth]="startMonth" [endMonth]="endMonth">
			<select brnCalendarYearSelect #years="brnCalendarYearSelect" ${attributes}>
				@for (option of years.options(); track option.value) {
					<option [value]="option.value">{{ option.value }}</option>
				}
			</select>
		</div>`,
		{
			imports: [...BrnCalendarImports],
			providers: [provideBrnCalendarConfig(config)],
			componentProperties: { today: TODAY, startMonth: months.startMonth, endMonth: months.endMonth },
		},
	);
	return [...screen.getByRole<HTMLSelectElement>('combobox').options].map(({ text }) => text);
}

const errorOf = (name: string, value: string): string =>
	name === 'yearsBefore'
		? `BrnCalendar: yearsBefore must be a whole number, got ${value}. ` +
			'The year select counts that many years before the year of today. ' +
			'Fix: set `yearsBefore` to a whole number such as 10, or set `startMonth`, whose year then ends the list on that side.'
		: `BrnCalendar: yearsAfter must be a whole number, got ${value}. ` +
			'The year select counts that many years after the year of today. ' +
			'Fix: set `yearsAfter` to a whole number such as 10, or set `endMonth`, whose year then ends the list on that side.';

describe('yearsBefore and yearsAfter', () => {
	it.each([
		['yearsBefore', 'yearsBefore="abc"', 'NaN'],
		['yearsAfter', 'yearsAfter="abc"', 'NaN'],
		['yearsBefore', '[yearsBefore]="1.5"', '1.5'],
		['yearsAfter', 'yearsAfter="1.5"', '1.5'],
		['yearsBefore', 'yearsBefore="Infinity"', 'Infinity'],
	])('throws an error that names %s for %s', async (name, attribute, value) => {
		await expect(years(attribute)).rejects.toThrow(errorOf(name, value));
	});

	it.each(['yearsBefore', 'yearsAfter'] as const)('throws the same error for %s of the config', async (name) => {
		await expect(years('', { [name]: Number.NaN })).rejects.toThrow(errorOf(name, 'NaN'));
	});

	it('takes whole numbers, also as text', async () => {
		expect(await years('yearsBefore="1" [yearsAfter]="2"')).toEqual(['2024', '2025', '2026', '2027']);
	});

	it('lets a 0 of the input win over the config', async () => {
		expect(await years('yearsBefore="0" [yearsAfter]="0"', { yearsBefore: 5, yearsAfter: 5 })).toEqual(['2025']);
	});

	it('does not read a setting whose side startMonth or endMonth decides', async () => {
		const months = { startMonth: new Date(2024, 0, 1), endMonth: new Date(2026, 0, 1) };
		expect(await years('yearsBefore="abc" yearsAfter="abc"', {}, months)).toEqual(['2024', '2025', '2026']);
	});

	it('counts a negative number as no years', async () => {
		expect(await years('[yearsBefore]="-3" [yearsAfter]="-1"')).toEqual(['2025']);
	});

	it('takes the setting of the config when the input is null or empty', async () => {
		expect(await years('[yearsBefore]="null" yearsAfter=""', { yearsBefore: 1, yearsAfter: 1 })).toEqual([
			'2024',
			'2025',
			'2026',
		]);
	});
});
