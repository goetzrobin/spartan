import {
	type BrnNavigationMenuFocusEvent,
	type BrnNavigationMenuFocusState,
	brnNavigationMenuFocusInside,
	initialBrnNavigationMenuFocus,
	nextBrnNavigationMenuFocus,
} from './brn-navigation-menu-focus';

type Panel = 'a' | 'b';
type State = BrnNavigationMenuFocusState<Panel>;
type Event = BrnNavigationMenuFocusEvent<Panel>;

const outside: State = { kind: 'outside' };
const insideA: State = { kind: 'inside', panel: 'a' };
const insideB: State = { kind: 'inside', panel: 'b' };

const table: readonly [string, State, Event, State][] = [
	['outside, focus-entered moves inside that panel', outside, { type: 'focus-entered', panel: 'a' }, insideA],
	['outside, focus-left changes nothing', outside, { type: 'focus-left', panel: 'a' }, outside],
	['outside, panel-removed changes nothing', outside, { type: 'panel-removed', panel: 'a' }, outside],
	['inside, focus-entered of the same panel changes nothing', insideA, { type: 'focus-entered', panel: 'a' }, insideA],
	['inside, focus-entered of another panel moves inside it', insideA, { type: 'focus-entered', panel: 'b' }, insideB],
	['inside, focus-left of that panel is outside', insideA, { type: 'focus-left', panel: 'a' }, outside],
	['inside, focus-left of another panel changes nothing', insideA, { type: 'focus-left', panel: 'b' }, insideA],
	[
		'inside, panel-removed of that panel is outside, as removing a node does not reliably fire focusout',
		insideA,
		{ type: 'panel-removed', panel: 'a' },
		outside,
	],
	['inside, panel-removed of another panel changes nothing', insideA, { type: 'panel-removed', panel: 'b' }, insideA],
];

describe('nextBrnNavigationMenuFocus', () => {
	it('starts outside', () => {
		expect(initialBrnNavigationMenuFocus<Panel>()).toEqual(outside);
	});

	it.each(table)('%s', (_name, state, event, expected) => {
		expect(nextBrnNavigationMenuFocus(state, event)).toEqual(expected);
	});

	it('has a row for every state and event', () => {
		const pairs = new Set(table.map(([, state, event]) => `${state.kind}×${event.type}`));
		const kinds = ['outside', 'inside'];
		const events = ['focus-entered', 'focus-left', 'panel-removed'];
		expect([...pairs].sort()).toEqual(kinds.flatMap((kind) => events.map((event) => `${kind}×${event}`)).sort());
	});

	it('knows which panel holds focus', () => {
		expect(brnNavigationMenuFocusInside(insideA, 'a')).toBe(true);
		expect(brnNavigationMenuFocusInside(insideA, 'b')).toBe(false);
		expect(brnNavigationMenuFocusInside(outside, 'a')).toBe(false);
	});
});
