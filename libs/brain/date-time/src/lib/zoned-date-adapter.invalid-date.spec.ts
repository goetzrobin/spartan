import { BrnNativeDateAdapter } from './native-date-adapter';
import { BrnZonedDateAdapter } from './zoned-date-adapter';

describe('BrnZonedDateAdapter with an invalid Date', () => {
	const zoned = new BrnZonedDateAdapter('Asia/Tokyo');
	const native = new BrnNativeDateAdapter();
	const invalid = new Date(Number.NaN);
	const valid = new Date(2024, 1, 29);

	it.each([
		'getYear',
		'getMonth',
		'getDate',
		'getDay',
		'getHours',
		'getMinutes',
		'getSeconds',
		'getMilliseconds',
		'getTime',
	] as const)('%s gives NaN, as the native adapter', (method) => {
		expect(native[method](invalid)).toBeNaN();
		expect(zoned[method](invalid)).toBeNaN();
	});

	it.each(['startOfMonth', 'endOfMonth', 'startOfDay', 'endOfDay'] as const)(
		'%s gives an invalid Date, as the native adapter',
		(method) => {
			expect(native[method](invalid).getTime()).toBeNaN();
			expect(zoned[method](invalid).getTime()).toBeNaN();
		},
	);

	it.each([{ years: 1 }, { months: 1 }, { days: 1 }, { hours: 1 }, { months: 1, hours: 1 }])(
		'adds and subtracts %o without a valid result, as the native adapter',
		(duration) => {
			for (const adapter of [native, zoned]) {
				expect(adapter.add(invalid, duration).getTime()).toBeNaN();
				expect(adapter.subtract(invalid, duration).getTime()).toBeNaN();
			}
		},
	);

	it('stays invalid when only some units are set, and is valid once all are', () => {
		const all = { year: 2024, month: 1, day: 29, hour: 1, minute: 2, second: 3, millisecond: 4 };
		for (const adapter of [native, zoned]) {
			expect(adapter.set(invalid, { year: 2024, month: 1, day: 29 }).getTime()).toBeNaN();
			expect(adapter.set(invalid, all)).toEqual(adapter.create(all));
		}
	});

	it.each(['isSameDay', 'isSameMonth', 'isSameYear', 'isEqual', 'isBefore', 'isAfter'] as const)(
		'%s is false with an invalid Date on either side, as the native adapter',
		(method) => {
			for (const adapter of [native, zoned]) {
				expect(adapter[method](invalid, valid)).toBe(false);
				expect(adapter[method](valid, invalid)).toBe(false);
				expect(adapter[method](invalid, invalid)).toBe(false);
			}
		},
	);
});
