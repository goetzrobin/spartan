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
	held: { type: 'trigger-press', trigger: T1, input: 'mouse', action: 'activate', release: 'pending' },
	focus: { type: 'hover-enter', trigger: T1, delay: 0, via: 'focus', warm: false },
	program: { type: 'program-open', trigger: T1 },
} as const satisfies Record<string, BrnPopoverEvent>;

describe('the release of the gesture that opened a popover', () => {
	it.each([
		{ by: 'hover', state: 'closing' },
		{ by: 'held', state: 'closing' },
		{ by: 'mouse', state: 'open' },
		{ by: 'keyboard', state: 'open' },
		{ by: 'focus', state: 'open' },
		{ by: 'program', state: 'open' },
	] as const)('a first release outside after a $by open leaves the popover $state', ({ by, state }) => {
		expect(kindAfter(opens[by], outside)).toBe(state);
	});

	it.each(['hover', 'held', 'mouse'] as const)(
		'a release inside after a %s open uses up the release, so a later one outside keeps it open',
		(by) => {
			expect(kindAfter(opens[by], inside)).toBe('open');
			expect(kindAfter(opens[by], inside, outside)).toBe('open');
		},
	);

	it('gives a new hover open its own pending release', () => {
		expect(kindAfter(opens.hover, inside, { type: 'program-close' }, opens.hover, outside)).toBe('closing');
	});

	it('stays with the gesture that opened it when a press then makes the popover sticky', () => {
		expect(kindAfter(opens.hover, opens.mouse, outside)).toBe('closing');
		expect(kindAfter(opens.focus, opens.held, outside)).toBe('open');
	});

	const controlled = brnDefaultContext(true);
	const shown: BrnPopoverEvent = { type: 'open-input', open: true };
	const hidden: BrnPopoverEvent = { type: 'open-input', open: false };
	const answered = (...events: BrnPopoverEvent[]) =>
		events.reduce(
			(state, event) => nextBrnPopoverState(state, event, controlled).state,
			initialBrnPopoverState(false, controlled),
		);

	it.each([
		['closed', []],
		['closing', [opens.keyboard, shown, { type: 'escape-key' }, hidden]],
	] as const)('is over when the button came up before the parent answered, while %s', (kind, before) => {
		expect(answered(...before, opens.held)).toMatchObject({ kind, openRequested: { release: 'pending' } });
		for (const release of [inside, outside]) {
			expect(answered(...before, opens.held, release, shown, outside).kind).toBe('open');
		}
		expect(answered(...before, opens.held, shown, outside)).toMatchObject({
			kind: 'open',
			closeRequested: { reason: 'cancel-open' },
		});
	});
});
