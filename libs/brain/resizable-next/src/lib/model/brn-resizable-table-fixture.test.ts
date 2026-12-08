import { brnPx } from '@spartan-ng/brain/core';
import {
	constraints,
	inputsOf,
	METRICS,
	offsetsOf,
	testContext,
	type TestContext,
	type TestEvent,
} from './brn-resizable-harness.test';
import type { BrnLayout, BrnPanelConstraints } from './brn-resizable-layout';
import {
	BRN_DEFAULT_GROUP_OPTIONS,
	type BrnGroupOptions,
	type BrnMembership,
	type BrnPanelEntry,
	type BrnPendingInput,
	type BrnResizableInteraction,
	type BrnResizableLive,
	type BrnResizableState,
	type BrnSeparation,
} from './brn-resizable-model';
import { nextBrnResizableState } from './brn-resizable-steps';

type Panel = string;
type Handle = string;
type State = BrnResizableState<Panel, Handle>;
type Live = BrnResizableLive<Panel, Handle>;

export const HANDLE = 'h';
export const OTHER_HANDLE = 'h2';
export const POINTER = 1;
const OTHER_POINTER = 2;
export const REGION: BrnSeparation<Panel, Handle> = { panels: ['a', 'b'], handle: HANDLE };
const START_LAYOUT: BrnLayout = { a: 50, b: 50 };
const DRAGGED_LAYOUT: BrnLayout = { a: 60, b: 40 };
const SAVED_KEY = 'spartan-resizable:g:a:b';

const [panelA, panelB, panelC] = constraints([
	{ panelId: 'a' },
	{ panelId: 'b', collapsible: true, minSize: 10 },
	{ panelId: 'c' },
]) as [BrnPanelConstraints, BrnPanelConstraints, BrnPanelConstraints];

export const context: TestContext = testContext({ handles: [HANDLE, OTHER_HANDLE] });

const options: BrnGroupOptions = { ...BRN_DEFAULT_GROUP_OPTIONS, autoSaveId: 'g' };

function entry(panel: BrnPanelConstraints): BrnPanelEntry<Panel> {
	return { panel: panel.panelId, inputs: inputsOf(panel), metrics: METRICS };
}

const hovering: BrnResizableInteraction<Panel, Handle> = { kind: 'hovering', region: REGION };
const dragging: BrnResizableInteraction<Panel, Handle> = {
	kind: 'dragging',
	region: REGION,
	pointerId: POINTER,
	origin: brnPx(500),
	startLayout: START_LAYOUT,
	edge: 'none',
};

const settled: BrnMembership<Panel> = { kind: 'settled' };
const awaitingC: BrnMembership<Panel> = { kind: 'awaiting', panels: ['c'] };
const PENDING_INPUT: BrnPendingInput = { kind: 'pending', value: [20, 30, 50] };

function unmeasured(membership: BrnMembership<Panel>): Live {
	return {
		kind: 'live',
		panels: [entry(panelA), entry(panelB)],
		membership,
		groupSize: brnPx(0),
		layout: { kind: 'unmeasured' },
		pendingInput: { kind: 'none' },
		layouts: [],
		reads: [],
		expanded: {},
		options,
	};
}

function resolved(
	layout: BrnLayout,
	interaction: BrnResizableInteraction<Panel, Handle>,
	membership: BrnMembership<Panel>,
): Live {
	return {
		...unmeasured(membership),
		groupSize: brnPx(1000),
		layout: { kind: 'resolved', layout, interaction },
		reads: [{ key: SAVED_KEY, saved: { kind: 'absent' } }],
	};
}

export const starts = {
	unmeasured: unmeasured(settled),
	'unmeasured/awaiting': unmeasured(awaitingC),
	'resolved/idle': resolved(START_LAYOUT, { kind: 'idle' }, settled),
	'resolved/idle/awaiting': resolved(START_LAYOUT, { kind: 'idle' }, awaitingC),
	'resolved/idle/pending': { ...resolved(START_LAYOUT, { kind: 'idle' }, settled), pendingInput: PENDING_INPUT },
	'resolved/hovering': resolved(START_LAYOUT, hovering, settled),
	'resolved/hovering/awaiting': resolved(START_LAYOUT, hovering, awaitingC),
	'resolved/dragging': resolved(DRAGGED_LAYOUT, dragging, settled),
	'resolved/dragging/awaiting': resolved(DRAGGED_LAYOUT, dragging, awaitingC),
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, State>;

export type Row = keyof typeof starts;

export interface Column {
	readonly event: TestEvent;
	readonly context?: Partial<TestContext>;
	readonly start?: (live: Live) => Live;
}

function withLayoutOf(live: Live, layout: BrnLayout): Live {
	switch (live.layout.kind) {
		case 'unmeasured': {
			return live;
		}
		case 'resolved': {
			return { ...live, layout: { ...live.layout, layout } };
		}
	}
}

const pressed: TestEvent = {
	type: 'pointer-pressed',
	pointerId: POINTER,
	button: 0,
	position: brnPx(500),
	region: REGION,
};
const keyed: TestEvent = { type: 'key-pressed', handle: HANDLE, key: 'ArrowRight', around: REGION, direction: 'ltr' };
const minimumA = { ...panelA, minSize: 70 };
const defaultA = { ...panelA, defaultSize: 30 };
const larger = { ...METRICS, fontSize: brnPx(20) };

export const columns = {
	measured: { event: { type: 'measured', groupSize: brnPx(800), metrics: [] } },
	'measured/zero': { event: { type: 'measured', groupSize: brnPx(0), metrics: [] } },
	'measured/metrics': {
		event: { type: 'measured', groupSize: brnPx(1000), metrics: [{ panel: 'a', metrics: larger }] },
	},
	'panel-announced': { event: { type: 'panel-announced', panel: 'c' } },
	'panel-announced/known': { event: { type: 'panel-announced', panel: 'a' } },
	'panel-added': {
		event: {
			type: 'panel-added',
			panel: 'c',
			inputs: inputsOf(panelC),
			metrics: METRICS,
			offsets: offsetsOf(['a', 'b', 'c']),
		},
	},
	'panel-added/awaiting-others': {
		event: {
			type: 'panel-added',
			panel: 'c',
			inputs: inputsOf(panelC),
			metrics: METRICS,
			offsets: offsetsOf(['a', 'b', 'c']),
		},
		start: (live) => ({ ...live, membership: { kind: 'awaiting', panels: ['c', 'd'] } }),
	},
	'panel-removed': { event: { type: 'panel-removed', panel: 'b' } },
	'panel-removed/awaiting-others': {
		event: { type: 'panel-removed', panel: 'b' },
		start: (live) => ({ ...live, membership: { kind: 'awaiting', panels: ['d'] } }),
	},
	'panel-removed/announced': { event: { type: 'panel-removed', panel: 'c' } },
	'panel-input-changed': { event: { type: 'panel-input-changed', panel: 'a', inputs: inputsOf(minimumA) } },
	'layout-input-changed': { event: { type: 'layout-input-changed', value: [30, 70] } },
	'layout-input-changed/wrong-length': { event: { type: 'layout-input-changed', value: [100] } },
	'options-changed/orientation': {
		event: { type: 'options-changed', options: { ...options, orientation: 'vertical' } },
	},
	'options-changed/disabled': { event: { type: 'options-changed', options: { ...options, disabled: true } } },
	'options-changed/keyboard-step': { event: { type: 'options-changed', options: { ...options, keyboardStep: 10 } } },
	'options-changed/auto-save-id': { event: { type: 'options-changed', options: { ...options, autoSaveId: 'other' } } },
	'options-changed/same': { event: { type: 'options-changed', options } },
	'storage-changed': { event: { type: 'storage-changed' } },
	'layout-loaded': { event: { type: 'layout-loaded', key: SAVED_KEY, text: '{"a":20,"b":80}' } },
	'layout-loaded/corrupt': { event: { type: 'layout-loaded', key: SAVED_KEY, text: 'not json' } },
	destroyed: { event: { type: 'destroyed' } },
	'pointer-moved': { event: { type: 'pointer-moved', pointerId: POINTER, position: brnPx(700), region: REGION } },
	'pointer-moved/same-layout': {
		event: { type: 'pointer-moved', pointerId: POINTER, position: brnPx(600), region: REGION },
	},
	'pointer-moved/no-region': {
		event: { type: 'pointer-moved', pointerId: POINTER, position: brnPx(600), region: null },
	},
	'pointer-moved/other-pointer': {
		event: { type: 'pointer-moved', pointerId: OTHER_POINTER, position: brnPx(700), region: REGION },
	},
	'pointer-left': { event: { type: 'pointer-left' } },
	'pointer-pressed': { event: pressed },
	'pointer-pressed/secondary-button': { event: { ...pressed, button: 2 } },
	'pointer-pressed/inert-handle': { event: pressed, context: { inert: [HANDLE] } },
	'pointer-pressed/no-region': { event: { ...pressed, region: null } },
	'pointer-pressed/other-pointer': { event: { ...pressed, pointerId: OTHER_POINTER } },
	'pointer-released': { event: { type: 'pointer-released', pointerId: POINTER, region: REGION } },
	'pointer-released/no-region': { event: { type: 'pointer-released', pointerId: POINTER, region: null } },
	'pointer-released/other-pointer': {
		event: { type: 'pointer-released', pointerId: OTHER_POINTER, region: REGION },
	},
	'pointer-cancelled': { event: { type: 'pointer-cancelled', pointerId: POINTER } },
	'pointer-cancelled/other-pointer': { event: { type: 'pointer-cancelled', pointerId: OTHER_POINTER } },
	'pointer-capture-lost': { event: { type: 'pointer-capture-lost', pointerId: POINTER } },
	'pointer-capture-lost/other-pointer': { event: { type: 'pointer-capture-lost', pointerId: OTHER_POINTER } },
	'key-pressed': { event: keyed },
	'key-pressed/rtl': { event: { ...keyed, direction: 'rtl' } },
	'key-pressed/inert-handle': { event: keyed, context: { inert: [HANDLE] } },
	'cycle-key-pressed': { event: { type: 'cycle-key-pressed', handle: HANDLE, direction: 'forward' } },
	'cycle-key-pressed/disabled': {
		event: { type: 'cycle-key-pressed', handle: HANDLE, direction: 'forward' },
		start: (live) => ({ ...live, options: { ...live.options, disabled: true } }),
	},
	'handle-double-clicked': { event: { type: 'handle-double-clicked', handle: HANDLE, around: REGION } },
	'handle-double-clicked/default-size': {
		event: { type: 'handle-double-clicked', handle: HANDLE, around: REGION },
		start: (live) => ({ ...live, panels: [entry(defaultA), entry(panelB)] }),
	},
	'program-layout': { event: { type: 'program-layout', layout: { a: 25, b: 75 } } },
	'program-resize': { event: { type: 'program-resize', panel: 'a', size: '70%' } },
	'program-resize/pixels': { event: { type: 'program-resize', panel: 'a', size: '300px' } },
	'program-collapse': { event: { type: 'program-collapse', panel: 'b' } },
	'program-collapse/not-collapsible': { event: { type: 'program-collapse', panel: 'a' } },
	'program-expand': {
		event: { type: 'program-expand', panel: 'b' },
		start: (live) => ({ ...withLayoutOf(live, { a: 100, b: 0 }), expanded: { b: 40 } }),
	},
	'program-expand/expanded': { event: { type: 'program-expand', panel: 'b' } },
} satisfies Record<string, Column>;

export type ColumnName = keyof typeof columns;

export function rowOf(state: State): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'live': {
			const awaiting = state.membership.kind === 'awaiting' ? '/awaiting' : '';
			const pending = state.pendingInput.kind === 'pending' ? '/pending' : '';
			switch (state.layout.kind) {
				case 'unmeasured': {
					return `unmeasured${awaiting}${pending}`;
				}
				case 'resolved': {
					return `resolved/${state.layout.interaction.kind}${awaiting}${pending}`;
				}
			}
		}
	}
}

function changes(before: State, after: State): Record<string, unknown> {
	if (before.kind !== 'live' || after.kind !== 'live') {
		return JSON.stringify(before) === JSON.stringify(after) ? {} : { ...after };
	}
	const keys = Object.keys(after) as (keyof Live)[];
	return Object.fromEntries(
		keys.flatMap((key) => {
			if (JSON.stringify(before[key]) === JSON.stringify(after[key])) return [];
			return [[key, key === 'panels' ? panelChanges(before.panels, after.panels) : after[key]]];
		}),
	);
}

function panelChanges(
	before: readonly BrnPanelEntry<Panel>[],
	after: readonly BrnPanelEntry<Panel>[],
): Record<string, unknown> {
	const changed = after.filter((entry) => {
		const old = before.find((candidate) => candidate.panel === entry.panel);
		return JSON.stringify(old) !== JSON.stringify(entry);
	});
	return {
		order: after.map((entry) => entry.panel),
		changed: Object.fromEntries(
			changed.map((entry) => [entry.panel, { inputs: entry.inputs, metrics: entry.metrics }]),
		),
	};
}

export function startOf(row: Row, column: ColumnName): State {
	const sent: Column = columns[column];
	const state: State = starts[row];
	return state.kind === 'live' && sent.start !== undefined ? sent.start(state) : state;
}

export function outcomeOf(row: Row, column: ColumnName): string {
	const sent: Column = columns[column];
	const before = startOf(row, column);
	const step = nextBrnResizableState(before, sent.event, { ...context, ...sent.context });
	return [
		rowOf(step.state),
		step.result.decision,
		JSON.stringify(changes(before, step.state)),
		JSON.stringify(step.commands),
	].join(' | ');
}
