import {
	type BrnHoverAreasEvent,
	type BrnHoverAreasState,
	brnLatestHoverArea,
	nextBrnHoverAreas,
} from './brn-popover-hover-areas';

const first = document.createElement('div');
const second = document.createElement('div');
const none: BrnHoverAreasState<HTMLElement> = { kind: 'none' };
const one: BrnHoverAreasState<HTMLElement> = { kind: 'areas', areas: [first] };
const two: BrnHoverAreasState<HTMLElement> = { kind: 'areas', areas: [first, second] };
const onlySecond: BrnHoverAreasState<HTMLElement> = { kind: 'areas', areas: [second] };
const added = (element: HTMLElement): BrnHoverAreasEvent<HTMLElement> => ({ type: 'area-added', element });
const removed = (element: HTMLElement): BrnHoverAreasEvent<HTMLElement> => ({ type: 'area-removed', element });

const table: readonly [
	string,
	BrnHoverAreasState<HTMLElement>,
	BrnHoverAreasEvent<HTMLElement>,
	BrnHoverAreasState<HTMLElement>,
][] = [
	['none, an added area is the only one', none, added(first), one],
	['none, removing an unknown area changes nothing', none, removed(first), none],
	['areas, an added area goes last', one, added(second), two],
	['areas, removing the last area leaves none', one, removed(first), none],
	['areas, removing an unknown area keeps the others', one, removed(second), one],
	['areas, removing the first area keeps the later one', two, removed(first), onlySecond],
];

describe('nextBrnHoverAreas', () => {
	it.each(table)('%s', (_, state, event, expected) => {
		const step = nextBrnHoverAreas(state, event);
		expect(step.state).toEqual(expected);
		expect(step.commands).toEqual([]);
	});

	it('has a row for every state and event', () => {
		const states: BrnHoverAreasState<HTMLElement>['kind'][] = ['none', 'areas'];
		const events: BrnHoverAreasEvent<HTMLElement>['type'][] = ['area-added', 'area-removed'];
		const covered = new Set(table.map(([, state, event]) => `${state.kind} x ${event.type}`));
		expect([...covered].sort()).toEqual(states.flatMap((state) => events.map((event) => `${state} x ${event}`)).sort());
	});

	it('takes the area registered last as the hover area', () => {
		expect(brnLatestHoverArea(none)).toBeNull();
		expect(brnLatestHoverArea(two)).toBe(second);
	});
});
