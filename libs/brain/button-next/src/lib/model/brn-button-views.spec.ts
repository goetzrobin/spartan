import { BRN_BUTTON_NO_ACTIVE_SOURCES, brnButtonBlocked, brnButtonContext } from './brn-button-context';
import { brnButtonKeyDown, brnButtonKeyUp } from './brn-button-keys';
import {
	BRN_BUTTON_INITIAL_STATE,
	type BrnButtonAvailability,
	type BrnButtonContext,
	type BrnButtonLive,
	type BrnButtonState,
} from './brn-button-model';
import { type BrnButtonHost, brnButtonHost, brnButtonMarks, brnButtonNativeByDefault } from './brn-button-views';

const NONE = BRN_BUTTON_NO_ACTIVE_SOURCES;
const ENABLED = brnButtonContext(false, false, NONE);
const DISABLED = brnButtonContext(true, false, NONE);
const FOCUSABLE = brnButtonContext(true, true, NONE);

function marks(state: BrnButtonState, context: BrnButtonContext, host: BrnButtonHost) {
	return brnButtonMarks(state, context, { host, type: 'button', tabIndex: null });
}

describe('the button views', () => {
	it('keeps native semantics for a button and a link, and makes any other host a custom button', () => {
		expect(brnButtonHost('button', true, true)).toBe('button');
		expect(brnButtonHost('A', true, true)).toBe('link');
		expect(brnButtonHost('SPAN', true, true)).toBe('custom');
		expect(brnButtonHost('BUTTON', false, false)).toBe('custom');
		expect(['BUTTON', 'A', 'SPAN'].map(brnButtonNativeByDefault)).toEqual([true, true, false]);
	});

	it('keeps native semantics for a button and a link with an href, and makes any other host a custom button', () => {
		expect(brnButtonHost('BUTTON', true, false)).toBe('button');
		expect(brnButtonHost('a', true, true)).toBe('link');
		expect(brnButtonHost('a', false, true)).toBe('custom-link');
		expect(brnButtonHost('a', true, false)).toBe('custom');
		expect(brnButtonHost('span', true, false)).toBe('custom');
		expect(brnButtonHost('button', false, false)).toBe('custom');
		expect(['button', 'a', 'span'].map(brnButtonNativeByDefault)).toEqual([true, true, false]);
	});

	it('resolves the inputs and the active sources into one availability', () => {
		expect(ENABLED).toEqual({ availability: 'enabled', announcedSource: 'none' });
		expect(DISABLED.availability).toBe('disabled');
		expect(FOCUSABLE.availability).toBe('focusable-disabled');
		expect(brnButtonContext(true, true, { ...NONE, disabled: true }).availability).toBe('disabled');
		expect(brnButtonContext(false, false, { ...NONE, disabled: false })).toEqual(ENABLED);
		const both = { ...NONE, announced: true, announcedAndStyled: true };
		expect(brnButtonContext(false, false, both).announcedSource).toBe('announced-and-styled');
		const availabilities: readonly BrnButtonAvailability[] = ['enabled', 'focusable-disabled', 'disabled'];
		expect(availabilities.map((at) => brnButtonBlocked(at, false))).toEqual([false, true, true]);
		expect(brnButtonBlocked('enabled', true)).toBe(true);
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
		expect(marks(state, ENABLED, 'custom-link')).toMatchObject({ role: 'button', tabIndex: 0, type: null });
	});

	it('announces an active aria-disabled source, and styles it only when asked to', () => {
		const state = BRN_BUTTON_INITIAL_STATE;
		const announced = brnButtonContext(false, false, { ...NONE, announced: true });
		const styled = brnButtonContext(false, false, { ...NONE, announcedAndStyled: true });
		expect(marks(state, announced, 'button')).toMatchObject({ ariaDisabled: 'true', dataDisabled: null });
		expect(marks(state, styled, 'button')).toMatchObject({ ariaDisabled: 'true', dataDisabled: '' });
	});

	it('shows hover and press only while the button can be used, and focus-visible unless fully disabled', () => {
		const pressed: BrnButtonLive = {
			...BRN_BUTTON_INITIAL_STATE,
			pointer: 'pressed',
			focus: 'focus-visible',
		};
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
		const custom = { host: 'custom', blocked: false } as const;
		const own = { own: true, prevented: false };
		expect(brnButtonKeyDown(custom, { key: 'Enter', ...own })).toBe('prevent-and-click');
		expect(brnButtonKeyDown(custom, { key: ' ', ...own })).toBe('prevent');
		expect(brnButtonKeyUp(custom, { key: ' ', ...own })).toBe('click');
		expect(brnButtonKeyDown(custom, { key: 'Enter', own: true, prevented: true })).toBe('pass');
		expect(brnButtonKeyDown(custom, { key: 'Enter', own: false, prevented: false })).toBe('pass');
		expect(brnButtonKeyDown({ ...custom, host: 'custom-link' }, { key: 'Enter', ...own })).toBe('pass');
		expect(brnButtonKeyUp({ ...custom, host: 'custom-link' }, { key: ' ', ...own })).toBe('click');
		expect(brnButtonKeyDown({ ...custom, host: 'button' }, { key: 'Enter', ...own })).toBe('pass');
		const blocked = { ...custom, blocked: true };
		expect(brnButtonKeyDown(blocked, { key: 'Enter', ...own })).toBe('swallow');
		expect(brnButtonKeyDown(blocked, { key: 'Tab', ...own })).toBe('pass');
		expect(brnButtonKeyDown(blocked, { key: 'a', ...own })).toBe('prevent');
		expect(brnButtonKeyUp(blocked, { key: ' ', ...own })).toBe('swallow');
	});

	it('leaves the composite navigation keys to an ancestor while blocked', () => {
		const blocked = { host: 'button', blocked: true } as const;
		const own = { own: true, prevented: false };
		for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End']) {
			expect(brnButtonKeyDown(blocked, { key, ...own })).toBe('pass');
		}
	});
});
