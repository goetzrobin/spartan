import {
	type BrnInside,
	type BrnInsidesEvent,
	type BrnInsidesState,
	brnInsidesDuring,
	nextBrnInsides,
} from './brn-popover-insides';

type State = BrnInsidesState<string>;
type Event = BrnInsidesEvent<string>;

const chips: BrnInside<string> = { element: 'chips', during: 'press' };
const group: BrnInside<string> = { element: 'group', during: 'press-and-focus' };
const groupAgain: BrnInside<string> = { element: 'group', during: 'press-and-focus' };

const none: State = { kind: 'none' };
const holding = (first: BrnInside<string>, ...rest: BrnInside<string>[]): State => ({
	kind: 'insides',
	insides: [first, ...rest],
});
const added = (inside: BrnInside<string>): Event => ({ type: 'inside-added', inside });
const removed = (inside: BrnInside<string>): Event => ({ type: 'inside-removed', inside });

const table: readonly { name: string; state: State; event: Event; expected: State }[] = [
	{ name: 'none, an added element is the only one', state: none, event: added(chips), expected: holding(chips) },
	{ name: 'none, an unknown removal changes nothing', state: none, event: removed(chips), expected: none },
	{ name: 'an added element goes last', state: holding(chips), event: added(group), expected: holding(chips, group) },
	{ name: 'removing the last one leaves none', state: holding(chips), event: removed(chips), expected: none },
	{
		name: 'an unknown removal keeps the others',
		state: holding(chips),
		event: removed(group),
		expected: holding(chips),
	},
	{
		name: 'removing the first one keeps the later one',
		state: holding(chips, group),
		event: removed(chips),
		expected: holding(group),
	},
];

describe('nextBrnInsides', () => {
	it.each(table)('$name', ({ state, event, expected }) => {
		expect(nextBrnInsides(state, event)).toEqual({ state: expected, commands: [], result: null });
	});

	it('has a row for every state and event', () => {
		const states: State['kind'][] = ['none', 'insides'];
		const events: Event['type'][] = ['inside-added', 'inside-removed'];
		const covered = new Set(table.map(({ state, event }) => `${state.kind} x ${event.type}`));
		expect([...covered].sort()).toEqual(states.flatMap((state) => events.map((event) => `${state} x ${event}`)).sort());
	});

	it('keeps an element that is registered twice until both registrations are undone', () => {
		const once = nextBrnInsides(holding(group, groupAgain), removed(group)).state;
		expect(brnInsidesDuring(once, 'press-and-focus')).toEqual(['group']);
		expect(nextBrnInsides(once, removed(groupAgain)).state).toEqual(none);
	});

	it.each([
		{ during: 'press', elements: ['chips'] },
		{ during: 'press-and-focus', elements: ['group'] },
	] as const)('gives the elements registered for $during only', ({ during, elements }) => {
		expect(brnInsidesDuring(holding(chips, group), during)).toEqual(elements);
		expect(brnInsidesDuring(none, during)).toEqual([]);
	});
});
