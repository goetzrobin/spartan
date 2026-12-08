import { brnToggleDataState } from './brn-toggle-views';

describe('the toggle views', () => {
	it('names the pressed state on and off', () => {
		expect(brnToggleDataState(false)).toBe('off');
		expect(brnToggleDataState(true)).toBe('on');
	});
});
