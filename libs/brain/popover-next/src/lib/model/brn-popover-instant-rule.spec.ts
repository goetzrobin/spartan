import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverInstant } from './brn-popover-derived';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const mouse: BrnPopoverEvent = {
	type: 'trigger-press',
	trigger: T1,
	input: 'mouse',
	action: 'activate',
	release: 'consumed',
};
const keyboard: BrnPopoverEvent = {
	type: 'trigger-press',
	trigger: T1,
	input: 'keyboard',
	action: 'activate',
	release: 'consumed',
};
const focusIn: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 0, via: 'focus', warm: false };
const accept = (open: boolean): BrnPopoverEvent => ({ type: 'open-input', open });

function run(events: BrnPopoverEvent[], context: BrnPopoverContext): BrnPopoverState[] {
	let state = initialBrnPopoverState(false, context);
	return events.map((event) => {
		state = nextBrnPopoverState(state, event, context).state;
		return state;
	});
}

const controlled = brnDefaultContext(true);
const free = brnDefaultContext(false);
const pressPopup = (states: BrnPopoverState[]) => states.map((state) => brnPopoverInstant(state, 'press-popup'));

describe('BrnPopover model, data-instant by the press-popup rule', () => {
	it('keeps the instant of a close request the parent accepts [root-85]', () => {
		const states = run(
			[keyboard, accept(true), { type: 'escape-key' }, accept(false), { type: 'exit-finished' }],
			controlled,
		);
		expect(pressPopup(states).slice(1)).toEqual(['click', 'click', 'dismiss', 'dismiss']);
	});

	it('drops the instant of the open request when the prop closes the popup [root-86]', () => {
		const states = run([keyboard, accept(true), accept(false), { type: 'exit-finished' }], controlled);
		expect(pressPopup(states).slice(1)).toEqual(['click', null, null]);
	});

	it('drops the instant of a dismissal when the prop reopens the popup [root-87]', () => {
		const states = run(
			[keyboard, accept(true), { type: 'escape-key' }, accept(false), { type: 'exit-finished' }, accept(true)],
			controlled,
		);
		expect(pressPopup(states).at(-1)).toBeNull();
	});

	it('gives click to a keyboard press that closes it, and nothing to a mouse press', () => {
		expect(pressPopup(run([keyboard, keyboard], free)).at(-1)).toBe('click');
		expect(pressPopup(run([mouse, mouse], free)).at(-1)).toBeNull();
	});

	it('gives nothing to an open or a close by trigger focus, unlike the hover-popup rule', () => {
		const opened = run([focusIn], free).at(-1);
		expect(opened?.kind).toBe('open');
		expect(opened && brnPopoverInstant(opened, 'press-popup')).toBeNull();
		expect(opened && brnPopoverInstant(opened, 'hover-popup')).toBe('focus');
	});

	it('gives nothing to an imperative close, and focus to a focus-out', () => {
		expect(pressPopup(run([mouse, { type: 'program-close' }], free)).at(-1)).toBeNull();
		expect(pressPopup(run([mouse, { type: 'focus-out' }], free)).at(-1)).toBe('focus');
	});

	it('records whether the parent or a request closed it', () => {
		expect(run([mouse, accept(true), accept(false)], controlled).at(-1)).toMatchObject({
			kind: 'closing',
			by: { kind: 'prop' },
		});
		expect(run([keyboard, keyboard], free).at(-1)).toMatchObject({
			kind: 'closing',
			by: { kind: 'request', press: 'keyboard' },
		});
	});
});
