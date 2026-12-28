import type { BrnPx } from '@spartan-ng/brain/core';
import type { BrnTabsEvent } from './brn-tabs-events';
import {
	BRN_TABS_OPEN_SLOT,
	brnInitialTabsState,
	type BrnTabsBox,
	type BrnTabsPlacement,
	type BrnTabsState,
	type BrnTabsStep,
} from './brn-tabs-model';
import { nextBrnTabsState } from './brn-tabs-steps';

export interface Parts {
	readonly tab: string;
	readonly panel: string;
	readonly presence: string;
	readonly list: string;
	readonly value: string | number;
	readonly source: string;
}

export type State = BrnTabsState<Parts>;
export type Event = BrnTabsEvent<Parts>;
export type Step = BrnTabsStep<Parts>;

const px = (value: number): BrnPx => value as BrnPx;

export const PLACEMENTS: readonly BrnTabsPlacement<Parts>[] = [
	{ tab: 'tab-a', left: px(0), top: px(0) },
	{ tab: 'tab-b', left: px(100), top: px(0) },
	{ tab: 'tab-c', left: px(200), top: px(0) },
];

export const BOX: BrnTabsBox = {
	left: px(0),
	right: px(200),
	top: px(0),
	bottom: px(0),
	width: px(100),
	height: px(40),
};

const UNBOUND: Extract<State, { kind: 'unbound' }> = { ...brnInitialTabsState<Parts>(0), kind: 'unbound' };

const CLOSED = { kind: 'closed' } as const;

const RESTING: Extract<State, { kind: 'resting' }> = {
	...UNBOUND,
	kind: 'resting',
	activateOnFocus: true,
	value: 'a',
	initial: { kind: 'established' },
	list: 'list',
	tabs: [
		{ tab: 'tab-a', value: 'a', disabled: false, id: 'id-a' },
		{ tab: 'tab-b', value: 'b', disabled: true, id: 'id-b' },
		{ tab: 'tab-c', value: 'c', disabled: false, id: 'id-c' },
	],
	hadTabs: true,
	panels: [
		{ panel: 'panel-a', value: 'a', id: 'pid-a', link: { kind: 'own', slot: BRN_TABS_OPEN_SLOT } },
		{ panel: 'panel-b', value: 'b', id: 'pid-b', link: { kind: 'own', slot: CLOSED } },
	],
	presences: [{ policy: 'while-selected', presence: 'presence-c', value: 'c', slot: CLOSED, view: 'absent' }],
	indicators: 1,
	box: BOX,
};

const ASKING: Extract<State, { kind: 'asking' }> = {
	...RESTING,
	kind: 'asking',
	asks: 1,
	proposal: { value: 'c', tab: 'tab-c', direction: 'right', source: 'click' },
};

function run(state: State, ...events: Event[]): State {
	return events.reduce<State>((current, event) => {
		const step = nextBrnTabsState<Parts>(current, event);
		const due = step.commands.flatMap((command): Event[] => {
			if (command.type === 'queue-mount') return [{ type: 'mount-due', presence: command.presence }];
			if (command.type === 'queue-unmount') return [{ type: 'unmount-due', presence: command.presence }];
			return [];
		});
		return run(step.state, ...due);
	}, state);
}

const TO_C: Event = { type: 'value-input-changed', value: 'c', placements: PLACEMENTS };
const TO_A: Event = { type: 'value-input-changed', value: 'a', placements: PLACEMENTS };
const ACTIVATED_BY_FOCUS: readonly Event[] = [
	{ type: 'tab-pointer-down', tab: 'tab-c', primary: true },
	{ type: 'tab-focused', tab: 'tab-c', source: 'focus', placements: PLACEMENTS },
	{ type: 'change-answered', ask: 1 },
	{ type: 'pointer-ended', press: 1 },
];
const FROM_START = run(
	UNBOUND,
	{ type: 'value-input-changed', value: 'b', placements: [] },
	{ type: 'inputs-bound' },
	{ type: 'list-added', list: 'list' },
	{ type: 'activate-on-focus-input-changed', value: true },
	{ type: 'tab-added', tab: 'tab-a', value: 'a', disabled: false, id: 'id-a' },
	{ type: 'tab-added', tab: 'tab-b', value: 'b', disabled: false, id: 'id-b' },
	{ type: 'tab-added', tab: 'tab-c', value: 'c', disabled: false, id: 'id-c' },
	{ type: 'panel-added', panel: 'panel-a', value: { kind: 'own', value: 'a' }, id: 'pid-a', presence: null },
	{ type: 'panel-added', panel: 'panel-b', value: { kind: 'own', value: 'b' }, id: 'pid-b', presence: null },
	{ type: 'parts-settled', placements: PLACEMENTS, panels: ['panel-a', 'panel-b'] },
);
const CONTROLLED: State = { ...RESTING, control: 'controlled' };
const SWITCHED = run(CONTROLLED, TO_C, {
	type: 'wait-ended',
	wait: { kind: 'starting-paint', change: 1, owner: { kind: 'presence', presence: 'presence-c' } },
});
const STARTING = run(
	CONTROLLED,
	TO_C,
	{ type: 'wait-ended', wait: { kind: 'ending-animations', change: 1, owner: { kind: 'panel', panel: 'panel-a' } } },
	TO_A,
);
const PAINTED = run(STARTING, {
	type: 'wait-ended',
	wait: { kind: 'starting-paint', change: 2, owner: { kind: 'panel', panel: 'panel-a' } },
});

const LINKED: Extract<State, { kind: 'resting' }> = {
	...RESTING,
	panels: [
		...RESTING.panels,
		{ panel: 'panel-c', value: 'c', id: 'pid-c', link: { kind: 'presence', presence: 'presence-c' } },
	],
	presences: [
		{ policy: 'always', presence: 'presence-c', value: 'c', slot: CLOSED, view: 'created' },
		{ policy: 'once-selected', presence: 'lazy-c', panel: 'panel-c', view: 'absent' },
		{ policy: 'once-selected', presence: 'lazy-b', panel: 'panel-b', view: 'absent' },
	],
};

export const rows = {
	unbound: UNBOUND,
	'unbound/controlled': { ...UNBOUND, control: 'controlled', value: 'b' },
	'unbound/explicit': { ...UNBOUND, value: 'b', initial: { kind: 'explicit-held', value: 'b' } },
	resting: RESTING,
	'resting/controlled': { ...RESTING, control: 'controlled' },
	'resting/controlled-from-start': FROM_START,
	'resting/unsettled': { ...RESTING, settled: false },
	'resting/list-manual': { ...RESTING, activateOnFocus: false },
	'resting/implicit-pending': { ...RESTING, initial: { kind: 'implicit-pending' } },
	'resting/implicit-unselected': {
		...RESTING,
		value: 0,
		initial: { kind: 'implicit-pending' },
		settled: false,
		panels: [
			{ panel: 'panel-a', value: 'a', id: 'pid-a', link: { kind: 'own', slot: CLOSED } },
			{ panel: 'panel-b', value: 'b', id: 'pid-b', link: { kind: 'own', slot: CLOSED } },
		],
		presences: [{ policy: 'while-selected', presence: 'presence-a', value: 'a', slot: CLOSED, view: 'absent' }],
		box: null,
	},
	'resting/explicit-held': {
		...RESTING,
		value: 'b',
		initial: { kind: 'explicit-held', value: 'b' },
		panels: [
			{ panel: 'panel-a', value: 'a', id: 'pid-a', link: { kind: 'own', slot: CLOSED } },
			{ panel: 'panel-b', value: 'b', id: 'pid-b', link: { kind: 'own', slot: BRN_TABS_OPEN_SLOT } },
		],
	},
	'resting/explicit-held-elsewhere': { ...RESTING, initial: { kind: 'explicit-held', value: 'b' } },
	'resting/primary-press': { ...RESTING, presses: 1, press: { kind: 'primary-down', tab: 'tab-c' } },
	'resting/primary-released': run(
		RESTING,
		{ type: 'tab-pointer-down', tab: 'tab-c', primary: true },
		{ type: 'pointer-ended', press: 1 },
	),
	'resting/secondary-press': { ...RESTING, presses: 1, press: { kind: 'secondary-down', tab: 'tab-c' } },
	'resting/activated-press-unfollowed': run(CONTROLLED, ...ACTIVATED_BY_FOCUS),
	'resting/activated-press': run(RESTING, ...ACTIVATED_BY_FOCUS),
	'resting/awaiting-tab': {
		...RESTING,
		control: 'controlled',
		value: 'z',
		direction: 'right',
		basis: { kind: 'awaiting-tab', from: 'a' },
		panels: [
			{ panel: 'panel-a', value: 'a', id: 'pid-a', link: { kind: 'own', slot: CLOSED } },
			{ panel: 'panel-b', value: 'b', id: 'pid-b', link: { kind: 'own', slot: CLOSED } },
		],
		box: null,
	},
	'resting/linked': LINKED,
	'resting/linked-queued': nextBrnTabsState<Parts>(LINKED, TO_C).state,
	'resting/queued': nextBrnTabsState<Parts>(CONTROLLED, TO_C).state,
	'resting/removing': {
		...RESTING,
		presences: [{ policy: 'while-selected', presence: 'presence-c', value: 'c', slot: CLOSED, view: 'removing' }],
	},
	'resting/switched': SWITCHED,
	'resting/starting': STARTING,
	'resting/painted': PAINTED,
	'resting/empty': { ...RESTING, tabs: [], panels: [], presences: [], box: null },
	asking: ASKING,
	'asking/controlled': { ...ASKING, control: 'controlled' },
	'asking/program': { ...ASKING, proposal: { value: 'c', tab: null, direction: 'right', source: null } },
	destroyed: { ...RESTING, kind: 'destroyed' },
} as const satisfies Record<string, State>;

export const columns = {
	'inputs-bound': { type: 'inputs-bound' },
	'value-input-changed/c': { type: 'value-input-changed', value: 'c', placements: PLACEMENTS },
	'value-input-changed/unknown': { type: 'value-input-changed', value: 'z', placements: PLACEMENTS },
	'value-input-changed/origin': { type: 'value-input-changed', value: 'a', placements: PLACEMENTS },
	'value-input-changed/null': { type: 'value-input-changed', value: null, placements: PLACEMENTS },
	'value-input-unbound': { type: 'value-input-unbound' },
	'default-value-input-changed/c': { type: 'default-value-input-changed', value: 'c' },
	'default-value-input-changed/null': { type: 'default-value-input-changed', value: null },
	'default-value-input-unbound': { type: 'default-value-input-unbound' },
	'orientation-input-changed': { type: 'orientation-input-changed', orientation: 'vertical' },
	'activate-on-focus-input-changed/true': { type: 'activate-on-focus-input-changed', value: true },
	'activate-on-focus-input-changed/false': { type: 'activate-on-focus-input-changed', value: false },
	'list-added': { type: 'list-added', list: 'other-list' },
	'list-removed': { type: 'list-removed', list: 'list' },
	'list-removed/other': { type: 'list-removed', list: 'other-list' },
	'tab-added': { type: 'tab-added', tab: 'tab-d', value: 'd', disabled: false, id: 'id-d' },
	'tab-added/awaited': { type: 'tab-added', tab: 'tab-z', value: 'z', disabled: false, id: 'id-z' },
	'tab-added/selected': { type: 'tab-added', tab: 'tab-a2', value: 'a', disabled: false, id: 'id-a2' },
	'tab-input-changed/disabled': {
		type: 'tab-input-changed',
		tab: 'tab-a',
		value: 'a',
		disabled: true,
		id: 'id-a',
	},
	'tab-input-changed/enabled': {
		type: 'tab-input-changed',
		tab: 'tab-b',
		value: 'b',
		disabled: false,
		id: 'id-b',
	},
	'tab-added/selected-disabled': { type: 'tab-added', tab: 'tab-a2', value: 'a', disabled: true, id: 'id-a2' },
	'tab-input-changed/value': { type: 'tab-input-changed', tab: 'tab-a', value: 'x', disabled: false, id: 'id-a' },
	'tab-removed': { type: 'tab-removed', tab: 'tab-a' },
	'tab-removed/unknown': { type: 'tab-removed', tab: 'tab-z' },
	'parts-moved': { type: 'parts-moved' },
	'parts-settled': { type: 'parts-settled', placements: PLACEMENTS, panels: ['panel-b', 'panel-a'] },
	'tab-pointer-down': { type: 'tab-pointer-down', tab: 'tab-c', primary: true },
	'tab-pointer-down/other': { type: 'tab-pointer-down', tab: 'tab-a', primary: true },
	'tab-pointer-down/secondary': { type: 'tab-pointer-down', tab: 'tab-c', primary: false },
	'pointer-ended': { type: 'pointer-ended', press: 1 },
	'pointer-ended/stale': { type: 'pointer-ended', press: 0 },
	'tab-focused': { type: 'tab-focused', tab: 'tab-c', source: 'focus', placements: PLACEMENTS },
	'tab-focused/disabled': { type: 'tab-focused', tab: 'tab-b', source: 'focus', placements: PLACEMENTS },
	'tab-focused/selected': { type: 'tab-focused', tab: 'tab-a', source: 'focus', placements: PLACEMENTS },
	'tab-pressed': {
		type: 'tab-pressed',
		tab: 'tab-c',
		source: 'click',
		via: 'pointer',
		modified: false,
		placements: PLACEMENTS,
	},
	'tab-pressed/key': {
		type: 'tab-pressed',
		tab: 'tab-c',
		source: 'key',
		via: 'key',
		modified: false,
		placements: PLACEMENTS,
	},
	'tab-pressed/key-modified': {
		type: 'tab-pressed',
		tab: 'tab-c',
		source: 'key',
		via: 'key',
		modified: true,
		placements: PLACEMENTS,
	},
	'tab-pressed/key-disabled': {
		type: 'tab-pressed',
		tab: 'tab-b',
		source: 'key',
		via: 'key',
		modified: false,
		placements: PLACEMENTS,
	},
	'tab-pressed/key-selected': {
		type: 'tab-pressed',
		tab: 'tab-a',
		source: 'key',
		via: 'key',
		modified: false,
		placements: PLACEMENTS,
	},
	'tab-pressed/script': {
		type: 'tab-pressed',
		tab: 'tab-c',
		source: 'click',
		via: 'script',
		modified: false,
		placements: PLACEMENTS,
	},
	'tab-pressed/disabled': {
		type: 'tab-pressed',
		tab: 'tab-b',
		source: 'click',
		via: 'pointer',
		modified: false,
		placements: PLACEMENTS,
	},
	'tab-pressed/selected': {
		type: 'tab-pressed',
		tab: 'tab-a',
		source: 'click',
		via: 'script',
		modified: false,
		placements: PLACEMENTS,
	},
	'program-select': { type: 'program-select', value: 'c', placements: PLACEMENTS },
	'program-select/disabled': { type: 'program-select', value: 'b', placements: PLACEMENTS },
	'program-select/unknown': { type: 'program-select', value: 'z', placements: PLACEMENTS },
	'program-select/same': { type: 'program-select', value: 'a', placements: PLACEMENTS },
	'change-cancelled': { type: 'change-cancelled', ask: 1 },
	'change-cancelled/stale': { type: 'change-cancelled', ask: 0 },
	'change-answered': { type: 'change-answered', ask: 1 },
	'change-answered/stale': { type: 'change-answered', ask: 0 },
	'panel-added': {
		type: 'panel-added',
		panel: 'panel-c2',
		value: { kind: 'own', value: 'c' },
		id: 'pid-c2',
		presence: 'presence-c',
	},
	'panel-added/own-differs': {
		type: 'panel-added',
		panel: 'panel-c4',
		value: { kind: 'own', value: 'a' },
		id: 'pid-c4',
		presence: 'presence-c',
	},
	'panel-added/inherited': {
		type: 'panel-added',
		panel: 'panel-c3',
		value: { kind: 'inherited' },
		id: 'pid-c3',
		presence: 'presence-c',
	},
	'panel-added/inherited-unknown': {
		type: 'panel-added',
		panel: 'panel-y',
		value: { kind: 'inherited' },
		id: 'pid-y',
		presence: 'presence-y',
	},
	'panel-added/bare-selected': {
		type: 'panel-added',
		panel: 'panel-a2',
		value: { kind: 'own', value: 'a' },
		id: 'pid-a2',
		presence: null,
	},
	'panel-input-changed': {
		type: 'panel-input-changed',
		panel: 'panel-b',
		value: { kind: 'own', value: 'a' },
		id: 'pid-b2',
	},
	'panel-input-changed/inherited': {
		type: 'panel-input-changed',
		panel: 'panel-c',
		value: { kind: 'inherited' },
		id: 'pid-c9',
	},
	'panel-input-changed/own-in-presence': {
		type: 'panel-input-changed',
		panel: 'panel-c',
		value: { kind: 'own', value: 'a' },
		id: 'pid-c',
	},
	'panel-input-changed/unknown': {
		type: 'panel-input-changed',
		panel: 'panel-z',
		value: { kind: 'own', value: 'a' },
		id: 'pid-z',
	},
	'panel-removed': { type: 'panel-removed', panel: 'panel-a' },
	'presence-added': { type: 'presence-added', presence: 'presence-a', value: 'a', policy: 'while-selected' },
	'presence-added/always': { type: 'presence-added', presence: 'presence-b', value: 'b', policy: 'always' },
	'lazy-added': { type: 'lazy-added', presence: 'lazy-b2', panel: 'panel-b' },
	'lazy-added/selected': { type: 'lazy-added', presence: 'lazy-a', panel: 'panel-a' },
	'lazy-added/unknown-panel': { type: 'lazy-added', presence: 'lazy-y', panel: 'panel-y' },
	'presence-input-changed': {
		type: 'presence-input-changed',
		presence: 'presence-c',
		value: 'c',
		policy: 'always',
	},
	'presence-input-changed/value': {
		type: 'presence-input-changed',
		presence: 'presence-c',
		value: 'a',
		policy: 'always',
	},
	'presence-input-changed/lazy': {
		type: 'presence-input-changed',
		presence: 'lazy-c',
		value: 'a',
		policy: 'while-selected',
	},
	'presence-removed': { type: 'presence-removed', presence: 'presence-c' },
	'mount-due': { type: 'mount-due', presence: 'presence-c' },
	'mount-due/lazy': { type: 'mount-due', presence: 'lazy-c' },
	'mount-due/unknown': { type: 'mount-due', presence: 'presence-y' },
	'unmount-due': { type: 'unmount-due', presence: 'presence-c' },
	'unmount-due/lazy': { type: 'unmount-due', presence: 'lazy-c' },
	'unmount-due/unknown': { type: 'unmount-due', presence: 'presence-y' },
	'wait-ended/frame': {
		type: 'wait-ended',
		wait: { kind: 'starting-frame', change: 2, owner: { kind: 'panel', panel: 'panel-a' } },
	},
	'wait-ended/paint': {
		type: 'wait-ended',
		wait: { kind: 'starting-paint', change: 2, owner: { kind: 'panel', panel: 'panel-a' } },
	},
	'wait-ended/animations': {
		type: 'wait-ended',
		wait: { kind: 'ending-animations', change: 2, owner: { kind: 'presence', presence: 'presence-c' } },
	},
	'wait-ended/animations-stale': {
		type: 'wait-ended',
		wait: { kind: 'ending-animations', change: 7, owner: { kind: 'presence', presence: 'presence-c' } },
	},
	'wait-ended/animations-panel': {
		type: 'wait-ended',
		wait: { kind: 'ending-animations', change: 1, owner: { kind: 'panel', panel: 'panel-a' } },
	},
	'wait-ended/frame-presence': {
		type: 'wait-ended',
		wait: { kind: 'starting-frame', change: 1, owner: { kind: 'presence', presence: 'presence-c' } },
	},
	'wait-ended/lazy': {
		type: 'wait-ended',
		wait: { kind: 'ending-animations', change: 0, owner: { kind: 'presence', presence: 'lazy-c' } },
	},
	'wait-ended/frame-stale': {
		type: 'wait-ended',
		wait: { kind: 'starting-frame', change: 7, owner: { kind: 'panel', panel: 'panel-a' } },
	},
	'indicator-added': { type: 'indicator-added' },
	'indicator-removed': { type: 'indicator-removed' },
	'layout-changed': { type: 'layout-changed' },
	'indicator-measured': {
		type: 'indicator-measured',
		tab: 'tab-a',
		list: 'list',
		box: { ...BOX, left: px(100), right: px(100) },
	},
	'indicator-measured/same': { type: 'indicator-measured', tab: 'tab-a', list: 'list', box: { ...BOX } },
	'indicator-measured/none': { type: 'indicator-measured', tab: 'tab-a', list: 'list', box: null },
	'indicator-measured/stale': { type: 'indicator-measured', tab: 'tab-c', list: 'list', box: BOX },
	'indicator-measured/other-list': { type: 'indicator-measured', tab: 'tab-a', list: 'other-list', box: BOX },
	destroyed: { type: 'destroyed' },
} as const satisfies Record<string, Event>;

export type Row = keyof typeof rows;
export type ColumnName = keyof typeof columns;

export function rowKind(row: Row): State['kind'] {
	return rows[row].kind;
}

export function columnType(column: ColumnName): Event['type'] {
	return columns[column].type;
}

function changedFields(before: State, after: State): Record<string, unknown> {
	const previous: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(
			([key, value]) => key !== 'kind' && JSON.stringify(previous[key]) !== JSON.stringify(value),
		),
	);
}

export function outcomeOf(before: State, step: Step): string {
	return [step.state.kind, JSON.stringify(changedFields(before, step.state)), JSON.stringify(step.commands)].join(
		' | ',
	);
}
