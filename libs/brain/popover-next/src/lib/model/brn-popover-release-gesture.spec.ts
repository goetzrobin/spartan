import { brnDefaultContext } from './brn-popover-context';
import { type BrnPopoverEvent, toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const free = brnDefaultContext(false);
const outside: BrnPopoverEvent = { type: 'press-released-outside' };
const inside: BrnPopoverEvent = { type: 'press-released-inside' };

function kindAfter(...events: BrnPopoverEvent[]): string {
	return events.reduce(
		(state, event) => nextBrnPopoverState(state, event, free).state,
		initialBrnPopoverState(false, free),
	).kind;
}

const opens = {
	hover: { type: 'hover-enter', trigger: T1, delay: 0, via: 'hover', warm: false },
	mouse: { type: 'trigger-press', trigger: T1, input: 'mouse', action: 'activate', release: 'consumed' },
	keyboard: { type: 'trigger-press', trigger: T1, input: 'keyboard', action: 'activate', release: 'consumed' },
	focus: { type: 'hover-enter', trigger: T1, delay: 0, via: 'focus', warm: false },
	program: { type: 'program-open', trigger: T1 },
} as const satisfies Record<string, BrnPopoverEvent>;

describe('the release of the gesture that opened a popover', () => {
	it.each([
		{ by: 'hover', state: 'closing' },
		{ by: 'mouse', state: 'open' },
		{ by: 'keyboard', state: 'open' },
		{ by: 'focus', state: 'open' },
		{ by: 'program', state: 'open' },
	] as const)('a first release outside after a $by open leaves the popover $state', ({ by, state }) => {
		expect(kindAfter(opens[by], outside)).toBe(state);
	});

	it.each(['hover', 'mouse'] as const)(
		'a release inside after a %s open uses up the release, so a later one outside keeps it open',
		(by) => {
			expect(kindAfter(opens[by], inside)).toBe('open');
			expect(kindAfter(opens[by], inside, outside)).toBe('open');
		},
	);

	it('gives a new hover open its own pending release', () => {
		expect(kindAfter(opens.hover, inside, { type: 'program-close' }, opens.hover, outside)).toBe('closing');
	});
});
