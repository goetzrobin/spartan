import { describe, expect, it } from 'vitest';
import type { BrnComboboxFilter } from './brn-combobox-matching';
import { brnComboboxFilter } from './brn-combobox-text-filter';

describe('useFilter.test.tsx on the rewrite: brnComboboxFilter', () => {
	it('uses default options when called without arguments [cbx-654]', () => {
		const filter = brnComboboxFilter();

		expect(filter.contains('Apple', 'app')).toBe(true);
	});

	it('matches the start and end of an item label [cbx-655]', () => {
		const filter = brnComboboxFilter({ locale: 'en' });

		expect(filter.startsWith('Éclair', 'ec')).toBe(true);
		expect(filter.startsWith('Éclair', 'clair')).toBe(false);
		expect(filter.startsWith('Éclair', '')).toBe(true);
		expect(filter.startsWith('Tea', 'teapot')).toBe(false);
		expect(filter.endsWith('Crème brûlée', 'BRULEE')).toBe(true);
		expect(filter.endsWith('Crème brûlée', 'crème')).toBe(false);
		expect(filter.endsWith('Crème brûlée', '')).toBe(true);
		expect(filter.endsWith('Tea', 'iced tea')).toBe(false);
		expect(filter.startsWith({ label: 'Banana' }, 'ban', (item) => item.label)).toBe(true);
	});

	it('filters selected and unselected items in single and multiple modes [cbx-656]', () => {
		const single = brnComboboxFilter({ locale: 'en', multiple: false, value: 'Apple' });
		expect(single.contains('Banana', 'apple')).toBe(true);
		expect(single.contains('Banana', 'nan')).toBe(true);

		const multiple = brnComboboxFilter({ locale: 'en', multiple: true, value: 'Apple' });
		expect(multiple.contains('Banana', 'apple')).toBe(false);
		expect(multiple.contains('Banana', 'nan')).toBe(true);
	});

	it('gives a contains that the combobox filter input takes', () => {
		const filter: BrnComboboxFilter = brnComboboxFilter({ multiple: true }).contains;

		expect(filter('Banana' as never, 'nan', (value) => String(value))).toBe(true);
	});
});
