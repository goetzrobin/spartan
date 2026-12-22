import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnFocusRecovery,
	type BrnPopoverCommand,
	type BrnPopoverContext,
	type BrnPopoverEvent,
	type BrnPopoverState,
	toBrnTriggerId,
} from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const before = { focus: () => undefined };
const press: BrnPopoverEvent = {
	type: 'trigger-press',
	trigger: T1,
	input: 'mouse',
	action: 'activate',
	release: 'consumed',
};
const POPUP_NOW: BrnPopoverCommand = { type: 'focus', target: 'popup-now' };

function lost(focusRecovery: BrnFocusRecovery, lastTabbable: { focus(): void } | null) {
	const context: BrnPopoverContext = { ...brnDefaultContext(false), focusRecovery };
	const open: BrnPopoverState = nextBrnPopoverState(initialBrnPopoverState(false, context), press, context).state;
	return nextBrnPopoverState(open, { type: 'popup-focus-lost', lastTabbable }, context).commands;
}

describe('where focus goes when the element that had it in the popup is gone', () => {
	it('goes to the popup now, and again in the next frame if it was dropped, by default', () => {
		expect(lost('popup', before)).toEqual([
			POPUP_NOW,
			{
				type: 'focus',
				target: 'popup',
				when: 'next-frame-if-dropped',
				trigger: T1,
				source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse', action: 'activate' } },
			},
		]);
	});

	it.each([before, null])('goes to the popup now, then on to a tabbable element in it, after %s', (lastTabbable) => {
		const commands = lost('tabbable', lastTabbable);
		expect(commands).toEqual([POPUP_NOW, { type: 'focus', target: 'recovered', lastTabbable }]);
	});
});
