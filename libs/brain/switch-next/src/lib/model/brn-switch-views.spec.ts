import { describe, expect, it } from 'vitest';
import { type BrnSwitchFacts, brnSwitchMarks, brnSwitchSubmission, brnSwitchTabIndex } from './brn-switch-views';

const PLAIN: BrnSwitchFacts = {
	checked: false,
	disabled: false,
	readonly: false,
	required: false,
	touched: false,
	dirty: false,
	focused: false,
	focusVisible: false,
	invalid: false,
};

describe('switch views', () => {
	it('marks an unchecked, untouched switch with its state only', () => {
		expect(brnSwitchMarks(PLAIN)).toEqual({
			state: 'unchecked',
			checked: null,
			unchecked: '',
			disabled: null,
			readonly: null,
			required: null,
			touched: null,
			dirty: null,
			filled: null,
			focused: null,
			focusVisible: null,
			invalid: null,
			spartanInvalid: null,
		});
	});

	it('marks every fact that holds, and a checked switch as filled', () => {
		expect(
			brnSwitchMarks({
				checked: true,
				disabled: true,
				readonly: true,
				required: true,
				touched: true,
				dirty: true,
				focused: true,
				focusVisible: true,
				invalid: true,
			}),
		).toEqual({
			state: 'checked',
			checked: '',
			unchecked: null,
			disabled: '',
			readonly: '',
			required: '',
			touched: '',
			dirty: '',
			filled: '',
			focused: '',
			focusVisible: '',
			invalid: '',
			spartanInvalid: 'true',
		});
	});

	it('submits the unchecked value only when the switch is off, named and has one', () => {
		expect(brnSwitchSubmission({ checked: false, name: 'wifi', uncheckedValue: 'off' })).toEqual({
			kind: 'unchecked',
			name: 'wifi',
			value: 'off',
		});
		expect(brnSwitchSubmission({ checked: true, name: 'wifi', uncheckedValue: 'off' })).toEqual({ kind: 'native' });
		expect(brnSwitchSubmission({ checked: false, name: null, uncheckedValue: 'off' })).toEqual({ kind: 'native' });
		expect(brnSwitchSubmission({ checked: false, name: '', uncheckedValue: 'off' })).toEqual({ kind: 'native' });
		expect(brnSwitchSubmission({ checked: false, name: 'wifi', uncheckedValue: null })).toEqual({ kind: 'native' });
	});

	it('takes a disabled switch out of the tab order', () => {
		expect(brnSwitchTabIndex(false, 0)).toBe(0);
		expect(brnSwitchTabIndex(false, 3)).toBe(3);
		expect(brnSwitchTabIndex(true, 3)).toBe(-1);
	});
});
