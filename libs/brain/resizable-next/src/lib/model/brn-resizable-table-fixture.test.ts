import { brnPx } from '@spartan-ng/brain/core';
import { brnCurrentLayout } from './brn-resizable-derived';
import {
	constraints,
	environmentOf,
	offsetsOf,
	testContext,
	type TestContext,
	type TestEvent,
} from './brn-resizable-harness.test';
import type { BrnLayout } from './brn-resizable-layout';
import type {
	BrnResizableCommand,
	BrnResizableInteraction,
	BrnResizableState,
	BrnSeparation,
} from './brn-resizable-model';
import { nextBrnResizableState } from './brn-resizable-steps';

type Panel = string;
type Handle = string;
type State = BrnResizableState<Panel, Handle>;

export const HANDLE = 'h';
export const OTHER_HANDLE = 'h2';
export const POINTER = 1;
export const REGION: BrnSeparation<Panel, Handle> = { panels: ['a', 'b'], handle: HANDLE };
const START_LAYOUT: BrnLayout = { a: 50, b: 50 };
const DRAGGED_LAYOUT: BrnLayout = { a: 60, b: 40 };

const panels = constraints([{ panelId: 'a' }, { panelId: 'b' }, { panelId: 'c' }]);
export const context: TestContext = {
	...testContext(panels, { handles: [HANDLE, OTHER_HANDLE] }),
	autoSaveId: 'g',
};

const hovering: BrnResizableInteraction<Panel, Handle> = { kind: 'hovering', region: REGION };
const dragging: BrnResizableInteraction<Panel, Handle> = {
	kind: 'dragging',
	region: REGION,
	pointerId: POINTER,
	origin: brnPx(500),
	startLayout: START_LAYOUT,
	edge: 'none',
};

function live(layout: BrnLayout | null, interaction: BrnResizableInteraction<Panel, Handle>): State {
	return {
		kind: 'live',
		panels: ['a', 'b'],
		groupSize: brnPx(layout === null ? 0 : 1000),
		layout: layout === null ? { kind: 'unmeasured' } : { kind: 'resolved', layout },
		layouts: [],
		expanded: {},
		interaction,
	};
}

export const starts = {
	'unmeasured/idle': live(null, { kind: 'idle' }),
	'unmeasured/hovering': live(null, hovering),
	'resolved/idle': live(START_LAYOUT, { kind: 'idle' }),
	'resolved/hovering': live(START_LAYOUT, hovering),
	'resolved/dragging': live(DRAGGED_LAYOUT, dragging),
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, State>;

export type Row = keyof typeof starts;

export interface Column {
	readonly event: TestEvent;
	readonly context?: Partial<TestContext>;
}

const pressed: TestEvent = {
	type: 'pointer-pressed',
	pointerId: POINTER,
	button: 0,
	position: brnPx(500),
	region: REGION,
};
const minimumA = constraints([{ panelId: 'a', minSize: 70 }, { panelId: 'b' }, { panelId: 'c' }]);
const defaultA = constraints([{ panelId: 'a', defaultSize: 30 }, { panelId: 'b' }, { panelId: 'c' }]);

function rendered(ids: readonly string[]): TestContext['environments'] {
	return new Map(
		constraints(ids.map((panelId) => ({ panelId }))).map((panel) => [panel.panelId, environmentOf(panel)]),
	);
}

export const columns = {
	measured: { event: { type: 'measured', groupSize: brnPx(800) } },
	'measured/zero': { event: { type: 'measured', groupSize: brnPx(0) } },
	'panel-added': { event: { type: 'panel-added', panel: 'c', offsets: offsetsOf(['a', 'b', 'c']) } },
	'panel-added/awaiting-others': {
		event: { type: 'panel-added', panel: 'c', offsets: offsetsOf(['a', 'b', 'c']) },
		context: { environments: rendered(['a', 'b', 'c', 'd']) },
	},
	'panel-removed': { event: { type: 'panel-removed', panel: 'b' }, context: { environments: rendered(['a']) } },
	'panel-removed/awaiting-others': {
		event: { type: 'panel-removed', panel: 'b' },
		context: { environments: rendered(['a', 'c']) },
	},
	'panel-input-changed': {
		event: { type: 'panel-input-changed', panel: 'a' },
		context: { environments: new Map(minimumA.map((panel) => [panel.panelId, environmentOf(panel)])) },
	},
	'layout-input-changed': { event: { type: 'layout-input-changed', value: [30, 70] } },
	'layout-input-changed/wrong-length': { event: { type: 'layout-input-changed', value: [100] } },
	destroyed: { event: { type: 'destroyed' } },
	'pointer-moved': { event: { type: 'pointer-moved', pointerId: POINTER, position: brnPx(600), region: REGION } },
	'pointer-moved/no-region': {
		event: { type: 'pointer-moved', pointerId: POINTER, position: brnPx(600), region: null },
	},
	'pointer-left': { event: { type: 'pointer-left' } },
	'pointer-pressed': { event: pressed },
	'pointer-pressed/secondary-button': { event: { ...pressed, button: 2 } },
	'pointer-pressed/inert-handle': { event: pressed, context: { inert: [HANDLE] } },
	'pointer-pressed/no-region': { event: { ...pressed, region: null } },
	'pointer-released': { event: { type: 'pointer-released', pointerId: POINTER, region: REGION } },
	'pointer-released/no-region': { event: { type: 'pointer-released', pointerId: POINTER, region: null } },
	'pointer-cancelled': { event: { type: 'pointer-cancelled', pointerId: POINTER } },
	'pointer-capture-lost': { event: { type: 'pointer-capture-lost', pointerId: POINTER } },
	'key-pressed': { event: { type: 'key-pressed', handle: HANDLE, key: 'ArrowRight', around: REGION } },
	'key-pressed/inert-handle': {
		event: { type: 'key-pressed', handle: HANDLE, key: 'ArrowRight', around: REGION },
		context: { inert: [HANDLE] },
	},
	'cycle-key-pressed': { event: { type: 'cycle-key-pressed', handle: HANDLE, direction: 'forward' } },
	'cycle-key-pressed/disabled': {
		event: { type: 'cycle-key-pressed', handle: HANDLE, direction: 'forward' },
		context: { disabled: true },
	},
	'handle-double-clicked': { event: { type: 'handle-double-clicked', handle: HANDLE, around: REGION } },
	'handle-double-clicked/default-size': {
		event: { type: 'handle-double-clicked', handle: HANDLE, around: REGION },
		context: { environments: new Map(defaultA.map((panel) => [panel.panelId, environmentOf(panel)])) },
	},
	'program-layout': { event: { type: 'program-layout', layout: { a: 60, b: 40 } } },
	'program-resize': { event: { type: 'program-resize', panel: 'a', size: 70 } },
	'program-collapse': { event: { type: 'program-collapse', panel: 'a' } },
	'program-expand': { event: { type: 'program-expand', panel: 'a' } },
} satisfies Record<string, Column>;

export type ColumnName = keyof typeof columns;

export function rowOf(state: State): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'live': {
			return `${state.layout.kind}/${state.interaction.kind}`;
		}
	}
}

function layoutText(state: State): string {
	if (state.kind === 'destroyed' || state.layout.kind === 'unmeasured') return '-';
	const layout = brnCurrentLayout(state);
	return Object.entries(layout)
		.map(([id, size]) => `${id}${Math.round(size * 100) / 100}`)
		.join(' ');
}

function commandText(command: BrnResizableCommand<Handle>): string {
	switch (command.type) {
		case 'capture-pointer':
		case 'release-pointer': {
			return `${command.type} ${command.pointerId}`;
		}
		case 'focus-handle': {
			return `${command.type} ${command.handle}`;
		}
		case 'drag-started':
		case 'drag-ended': {
			return command.type;
		}
		case 'report-layout':
		case 'complete-layout': {
			return `${command.type} ${command.values.map((value) => Math.round(value * 100) / 100).join(',')}`;
		}
		case 'save-layout': {
			return `${command.type} ${command.key}`;
		}
		case 'panel-resized': {
			return `${command.type} ${command.panelId} ${Math.round(command.size.asPercentage * 100) / 100}`;
		}
	}
}

export function outcomeOf(row: Row, column: ColumnName): string {
	const sent: Column = columns[column];
	const step = nextBrnResizableState(starts[row], sent.event, { ...context, ...sent.context });
	const commands = step.commands.map(commandText).join('; ');
	return [rowOf(step.state), layoutText(step.state), step.result, commands].join(' | ');
}
