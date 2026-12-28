import { render, screen } from '@testing-library/angular';
import { HlmCalendarImports, provideHlmCalendarConfig } from '../index';

const monday = new Date(2022, 10, 21);
const tuesday = new Date(2022, 10, 22);

async function names(attributes: string, providers: ReturnType<typeof provideHlmCalendarConfig>[] = []) {
	await render(`<hlm-calendar [defaultFocusedDate]="monday" ${attributes} />`, {
		imports: [...HlmCalendarImports],
		providers,
		componentProperties: { monday, tuesday, both: [monday, tuesday] },
	});
	const cells = screen.getAllByRole('gridcell');
	return ['21', '22'].map((day) =>
		cells
			.find((cell) => cell.textContent.trim() === day)
			?.querySelector('button')
			?.getAttribute('aria-label'),
	);
}

describe('the names of the days', () => {
	it('return the label: when the day is selected [rdp-194]', async () => {
		expect(await names('[today]="tuesday" [value]="monday"')).toEqual([
			'Monday, November 21, 2022, selected',
			'Today, Tuesday, November 22, 2022',
		]);
	});

	it('return the label: when the day is today [rdp-195]', async () => {
		expect(await names('[today]="monday"')).toEqual(['Today, Monday, November 21, 2022', 'Tuesday, November 22, 2022']);
	});

	it('name each selected day of several, and today when it is one of them', async () => {
		expect(await names('mode="multiple" [today]="monday" [value]="both"')).toEqual([
			'Today, Monday, November 21, 2022, selected',
			'Tuesday, November 22, 2022, selected',
		]);
	});

	it('name every day of a range selected, also those in the middle', async () => {
		await render(`<hlm-calendar mode="range" [today]="today" [defaultValue]="range" />`, {
			imports: [...HlmCalendarImports],
			componentProperties: {
				today: new Date(2022, 10, 1),
				range: { start: new Date(2022, 10, 20), end: new Date(2022, 10, 22) },
			},
		});
		const selected = screen.getAllByRole('button', { name: /, selected$/ });
		expect(selected.map((button) => button.getAttribute('aria-label'))).toEqual([
			'Sunday, November 20, 2022, selected',
			'Monday, November 21, 2022, selected',
			'Tuesday, November 22, 2022, selected',
		]);
	});

	it('take the two words from the configuration', async () => {
		const german = provideHlmCalendarConfig({ locale: 'de', todayLabel: 'Heute', selectedLabel: 'ausgewählt' });
		expect(await names('[today]="monday" [value]="monday"', [german])).toEqual([
			'Heute, Montag, 21. November 2022, ausgewählt',
			'Dienstag, 22. November 2022',
		]);
	});

	it('take them from the labels input, and leave an empty one out', async () => {
		expect(
			await names(`[today]="monday" [value]="monday" [labels]="{ todayLabel: '', selectedLabel: 'chosen' }"`),
		).toEqual(['Monday, November 21, 2022, chosen', 'Tuesday, November 22, 2022']);
	});
});
