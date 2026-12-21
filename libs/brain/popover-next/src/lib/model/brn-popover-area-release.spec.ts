import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const plain = brnDefaultContext(false);
const areaPress: BrnPopoverEvent = { type: 'area-press', input: 'mouse', releaseDelay: brnMs(500) };
const delayPassed: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'area-release', trigger: null };
const outside: BrnPopoverEvent = { type: 'press-released-outside' };
const inside: BrnPopoverEvent = { type: 'press-released-inside' };

function after(...events: BrnPopoverEvent[]): BrnPopoverState {
	return events.reduce(
		(state, event) => nextBrnPopoverState(state, event, plain).state,
		initialBrnPopoverState(false, plain),
	);
}

const send = (state: BrnPopoverState, event: BrnPopoverEvent): BrnPopoverStep =>
	nextBrnPopoverState(state, event, plain);

describe('the first release after an area press', () => {
	it('starts the release delay when the area press opens the popup', () => {
		const opened = send(initialBrnPopoverState(false, plain), areaPress);
		expect(opened.commands).toContainEqual({ type: 'start-timer', timer: 'area-release', ms: 500, trigger: null });
		expect(opened.state).toMatchObject({ kind: 'open', owner: { kind: 'area', release: 'waiting' } });
	});

	it('ignores a release outside before the delay passes, and uses it up', () => {
		const released = send(after(areaPress), outside);
		expect(released.state).toMatchObject({ kind: 'open', owner: { release: 'consumed' } });
		expect(released.request).toBeNull();

		const later = send(after(areaPress, outside, delayPassed), outside);
		expect(later.state.kind).toBe('open');
	});

	it('closes as cancel-open on a release outside after the delay passes', () => {
		const released = send(after(areaPress, delayPassed), outside);
		expect(released.state).toMatchObject({ kind: 'closing', reason: 'cancel-open' });
		expect(released.request).toEqual({ open: false, reason: 'cancel-open', trigger: null });
	});

	it('keeps the popup open on a release inside after the delay, and uses the release up', () => {
		const released = send(after(areaPress, delayPassed), inside);
		expect(released.state).toMatchObject({ kind: 'open', owner: { release: 'consumed' } });
		expect(send(released.state, outside).state.kind).toBe('open');
	});

	it('starts the wait again on a new area press while open', () => {
		const again = send(after(areaPress, delayPassed), areaPress);
		expect(again.state).toMatchObject({ kind: 'open', owner: { release: 'waiting' } });
		expect(again.commands).toEqual([{ type: 'start-timer', timer: 'area-release', ms: 500, trigger: null }]);
		expect(send(again.state, outside).state.kind).toBe('open');
	});
});
