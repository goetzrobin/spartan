import { provideHijriDateAdapter } from '@spartan-ng/brain/date-time';
import { render, screen } from '@testing-library/angular';
import { HlmCalendarImports, provideHlmCalendarConfig } from '../index';

interface Shown {
	readonly today: Date;
	readonly month: Date;
	readonly startMonth: Date | undefined;
	readonly endMonth: Date | undefined;
}

const FIRST = new Date(1924, 7, 1);
const LAST = new Date(2077, 10, 16);
const TODAY = new Date(2025, 2, 8);

async function years(shown: Partial<Shown>, span: { yearsBefore?: number; yearsAfter?: number } = {}) {
	await render(
		`<hlm-calendar
			calendar="islamic-umalqura"
			locale="en-US"
			captionLayout="dropdown-years"
			[today]="today"
			[month]="month"
			[startMonth]="startMonth"
			[endMonth]="endMonth"
		/>`,
		{
			imports: [...HlmCalendarImports],
			providers: [provideHijriDateAdapter(), provideHlmCalendarConfig(span)],
			componentProperties: { today: TODAY, month: TODAY, startMonth: undefined, endMonth: undefined, ...shown },
		},
	);
	const { options } = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Year' });
	return { first: options[0]?.text, last: options[options.length - 1]?.text, count: options.length };
}

describe('the year select of a calendar with a first and a last year', () => {
	it('lists 100 years before today and none after it by default, where react-day-picker lists every year', async () => {
		expect(await years({})).toEqual({ first: '1346', last: '1446', count: 101 });
	});

	it('follows yearsBefore and yearsAfter', async () => {
		expect(await years({}, { yearsBefore: 2, yearsAfter: 3 })).toEqual({ first: '1444', last: '1449', count: 6 });
	});

	it('ends at the supported years when the settings reach beyond them', async () => {
		expect(await years({}, { yearsBefore: 500, yearsAfter: 500 })).toEqual({ first: '1343', last: '1500', count: 158 });
	});

	it('takes startMonth before yearsBefore', async () => {
		expect(await years({ startMonth: FIRST }, { yearsBefore: 2, yearsAfter: 3 })).toMatchObject({
			first: '1343',
			last: '1449',
		});
	});

	it('takes endMonth before yearsAfter', async () => {
		expect(await years({ endMonth: LAST }, { yearsBefore: 2, yearsAfter: 3 })).toMatchObject({
			first: '1444',
			last: '1500',
		});
	});

	it('lists the shown year when it lies outside the settings', async () => {
		expect(await years({ month: LAST }, { yearsBefore: 2, yearsAfter: 3 })).toMatchObject({
			first: '1444',
			last: '1500',
		});
	});
});
