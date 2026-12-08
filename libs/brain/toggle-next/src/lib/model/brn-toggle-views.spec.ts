import { rows } from './brn-toggle-table-fixture.test';
import { brnToggleDataState, brnToggleDisabled, brnToggleWrittenPressed } from './brn-toggle-views';

describe('the toggle views', () => {
	it('is disabled by its input or by its form control', () => {
		expect(brnToggleDisabled(rows.resting)).toBe(false);
		expect(brnToggleDisabled(rows['resting/disabled'])).toBe(true);
		expect(brnToggleDisabled(rows['resting/form-disabled'])).toBe(true);
	});

	it('names the pressed state on and off', () => {
		expect(brnToggleDataState(rows.resting)).toBe('off');
		expect(brnToggleDataState(rows['resting/pressed'])).toBe('on');
	});

	it('reads only true from a form as pressed', () => {
		expect(brnToggleWrittenPressed(true)).toBe(true);
		for (const value of [false, null, undefined, 'true', 1, {}]) expect(brnToggleWrittenPressed(value)).toBe(false);
	});
});
