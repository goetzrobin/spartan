import { brnMenuMarksSelected } from './brn-menu-derived';
import { starts } from './brn-menu-virtual-table-fixture.test';

describe('the item a filterable menu marks selected for WebKit', () => {
	it('is the highlighted item while the input shows its focus ring', () => {
		const state = starts['browsing/none/open'];
		expect(brnMenuMarksSelected(state, 'c', 'through-popup')).toBe(true);
		expect(brnMenuMarksSelected(state, 'b', 'through-popup')).toBe(false);
	});

	it('is none where the platform reads the highlight without it', () => {
		expect(brnMenuMarksSelected(starts['browsing/none/open'], 'c', 'none')).toBe(false);
	});

	it('is none while the filter is closed or nothing is highlighted', () => {
		expect(brnMenuMarksSelected(starts['idle/closed'], 'c', 'through-popup')).toBe(false);
		expect(brnMenuMarksSelected(starts['browsing/none/open/unhighlighted'], 'c', 'through-popup')).toBe(false);
	});
});
