import { brnButtonKeyDown, brnButtonKeyUp } from './brn-button-keys';
import { BRN_BUTTON_INITIAL_STATE, type BrnButtonInputs, type BrnButtonState } from './brn-button-model';
import { brnButtonHost, brnButtonMarks, brnButtonNativeByDefault } from './brn-button-views';

const ENABLED: BrnButtonInputs = { disabled: false, focusableWhenDisabled: false };
const DISABLED: BrnButtonInputs = { disabled: true, focusableWhenDisabled: false };
const FOCUSABLE: BrnButtonInputs = { disabled: true, focusableWhenDisabled: true };

function marks(state: BrnButtonState, inputs: BrnButtonInputs, host: 'button' | 'link' | 'custom') {
	return brnButtonMarks(state, inputs, { host, type: 'button', tabIndex: null });
}

describe('the button views', () => {
	it('keeps native semantics for a button and a link, and makes any other host a custom button', () => {
		expect(brnButtonHost('BUTTON', true)).toBe('button');
		expect(brnButtonHost('a', true)).toBe('link');
		expect(brnButtonHost('span', true)).toBe('custom');
		expect(brnButtonHost('button', false)).toBe('custom');
		expect(['button', 'a', 'span'].map(brnButtonNativeByDefault)).toEqual([true, true, false]);
	});

	it('writes the disabled attributes of each host as Base UI does', () => {
		const state = BRN_BUTTON_INITIAL_STATE;
		expect(marks(state, DISABLED, 'button')).toMatchObject({
			disabled: '',
			ariaDisabled: null,
			dataDisabled: '',
			tabIndex: 0,
			type: 'button',
			role: null,
		});
		expect(marks(state, FOCUSABLE, 'button')).toMatchObject({ disabled: null, ariaDisabled: 'true', tabIndex: 0 });
		expect(marks(state, DISABLED, 'custom')).toMatchObject({
			disabled: null,
			ariaDisabled: 'true',
			tabIndex: -1,
			role: 'button',
			type: null,
		});
		expect(marks(state, FOCUSABLE, 'custom')).toMatchObject({ ariaDisabled: 'true', tabIndex: 0 });
		expect(marks(state, DISABLED, 'link')).toMatchObject({ ariaDisabled: 'true', tabIndex: -1, role: null });
		expect(marks(state, ENABLED, 'link')).toMatchObject({ ariaDisabled: null, tabIndex: null, dataDisabled: null });
	});

	it('shows hover and press only while the button can be used, and focus-visible unless fully disabled', () => {
		const pressed: BrnButtonState = { ...BRN_BUTTON_INITIAL_STATE, pointer: 'pressed', focus: 'focus-visible' };
		expect(marks(pressed, ENABLED, 'button')).toMatchObject({ hover: '', press: '', focusVisible: '' });
		expect(marks(pressed, FOCUSABLE, 'button')).toMatchObject({ hover: null, press: null, focusVisible: '' });
		expect(marks(pressed, DISABLED, 'button')).toMatchObject({ hover: null, press: null, focusVisible: null });
		expect(marks({ ...pressed, pending: true }, ENABLED, 'button')).toMatchObject({
			hover: null,
			press: null,
			pending: '',
			ariaDisabled: 'true',
			focusVisible: '',
		});
		expect(marks({ kind: 'destroyed' }, ENABLED, 'button')).toMatchObject({ hover: null, pending: null });
	});

	it('activates a custom host with Enter on keydown and Space on keyup, and blocks both while disabled', () => {
		const custom = { host: 'custom', link: false, blocked: false } as const;
		const own = { own: true, prevented: false };
		expect(brnButtonKeyDown(custom, { key: 'Enter', ...own })).toBe('prevent-and-click');
		expect(brnButtonKeyDown(custom, { key: ' ', ...own })).toBe('prevent');
		expect(brnButtonKeyUp(custom, { key: ' ', ...own })).toBe('click');
		expect(brnButtonKeyDown(custom, { key: 'Enter', own: true, prevented: true })).toBe('pass');
		expect(brnButtonKeyDown(custom, { key: 'Enter', own: false, prevented: false })).toBe('pass');
		expect(brnButtonKeyDown({ ...custom, link: true }, { key: 'Enter', ...own })).toBe('pass');
		expect(brnButtonKeyDown({ ...custom, host: 'button' }, { key: 'Enter', ...own })).toBe('pass');
		const blocked = { ...custom, blocked: true };
		expect(brnButtonKeyDown(blocked, { key: 'Enter', ...own })).toBe('swallow');
		expect(brnButtonKeyDown(blocked, { key: 'Tab', ...own })).toBe('pass');
		expect(brnButtonKeyDown(blocked, { key: 'a', ...own })).toBe('prevent');
		expect(brnButtonKeyUp(blocked, { key: ' ', ...own })).toBe('swallow');
	});
});
