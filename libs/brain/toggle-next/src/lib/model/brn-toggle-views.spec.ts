import {
	brnToggleDataState,
	brnToggleGroupedDisabled,
	brnToggleGroupValue,
	brnToggleHasValue,
} from './brn-toggle-views';

describe('the toggle views', () => {
	it('names the pressed state on and off', () => {
		expect(brnToggleDataState(false)).toBe('off');
		expect(brnToggleDataState(true)).toBe('on');
	});

	it('stands in a group for its value, and for its id when it has none', () => {
		expect(brnToggleGroupValue('bold', 'id-1')).toBe('bold');
		expect(brnToggleGroupValue(0, 'id-1')).toBe(0);
		expect(brnToggleGroupValue(false, 'id-1')).toBe(false);
		for (const none of [undefined, null, '']) {
			expect(brnToggleHasValue(none)).toBe(false);
			expect(brnToggleGroupValue(none, 'id-1')).toBe('id-1');
		}
	});

	it('says aria-disabled only inside a group', () => {
		expect(brnToggleGroupedDisabled(false, true)).toBeNull();
		expect(brnToggleGroupedDisabled(true, true)).toBe(true);
		expect(brnToggleGroupedDisabled(true, false)).toBe(false);
	});
});
