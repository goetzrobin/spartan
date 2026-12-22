import { render, screen } from '@testing-library/angular';
import { BrnCalendarImports, provideBrnCalendarConfig, type BrnCalendarConfig } from '../index';

const TODAY = new Date(2025, 4, 15);

async function years(attributes: string, config: Partial<BrnCalendarConfig> = {}): Promise<readonly string[]> {
	await render(
		`<div brnCalendarRoot [today]="today">
			<select brnCalendarYearSelect #years="brnCalendarYearSelect" ${attributes}>
				@for (option of years.options(); track option.value) {
					<option [value]="option.value">{{ option.value }}</option>
				}
			</select>
		</div>`,
		{
			imports: [...BrnCalendarImports],
			providers: [provideBrnCalendarConfig(config)],
			componentProperties: { today: TODAY },
		},
	);
	return [...screen.getByRole<HTMLSelectElement>('combobox').options].map(({ text }) => text);
}

const errorOf = (name: string, value: string): string =>
	`BrnCalendar: ${name} must be a whole number, got ${value}. The year select lists that many years beside this year. ` +
	`Fix: set \`${name}\` to a whole number such as 10.`;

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
