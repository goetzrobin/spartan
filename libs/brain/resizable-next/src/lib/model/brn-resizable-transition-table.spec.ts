import { brnPx } from '@spartan-ng/brain/core';
import { describe, expect, test } from 'vitest';
import type { BrnPanelConstraints } from './brn-resizable-layout';
import {
	brnInitialResizableState,
	type BrnResizableCommand,
	type BrnResizableContext,
	type BrnResizableEvent,
	type BrnResizableInteraction,
	type BrnResizableState,
} from './brn-resizable-model';
import { nextBrnResizableState } from './brn-resizable-steps';

type Panel = string;
type Handle = string;
type Row = BrnResizableInteraction<Handle>['kind'];
type EventType = BrnResizableEvent<Panel, Handle>['type'];
type Variant =
	| 'pointer-pressed/secondary-button'
	| 'pointer-pressed/inert-handle'
	| 'pointer-released/layout-changed'
	| 'key-pressed/inert-handle'
	| 'cycle-key-pressed/inert-handle';
type Column = EventType | Variant;
type CommandType = BrnResizableCommand<Handle>['type'];
type Outcome = readonly [Row, ...CommandType[]];

const HANDLE = 'h';
const OTHER_HANDLE = 'h2';
const POINTER = 1;
const ORIGIN = brnPx(500);
const LAYOUT = { a: 50, b: 50 };
const MOVED_LAYOUT = { a: 60, b: 40 };

const panelConstraints: readonly BrnPanelConstraints[] = ['a', 'b'].map((panelId) => ({
	panelId,
	collapsedSize: 0,
	collapsible: false,
	defaultSize: null,
	maxSize: 100,
	minSize: 0,
}));

const context: BrnResizableContext<Panel, Handle> = {
	panels: ['a', 'b'],
	handles: [HANDLE, OTHER_HANDLE],
	inert: [],
	constraints: panelConstraints,
	layout: LAYOUT,
	input: [50, 50],
	orientation: 'horizontal',
	direction: 'ltr',
	disabled: false,
	keyboardStep: 5,
};

const interactions: Record<Row, BrnResizableInteraction<Handle>> = {
	idle: { kind: 'idle' },
	hovering: { kind: 'hovering', handle: HANDLE },
	dragging: {
		kind: 'dragging',
		handle: HANDLE,
		pointerId: POINTER,
		origin: ORIGIN,
		startLayout: LAYOUT,
		edge: 'none',
	},
};

function start(row: Row): BrnResizableState<Panel, Handle> {
	return {
		...brnInitialResizableState<Panel, Handle>(brnPx(1000)),
		reported: LAYOUT,
		interaction: interactions[row],
	};
}

const pressed: BrnResizableEvent<Panel, Handle> = {
	type: 'pointer-pressed',
	handle: HANDLE,
	pointerId: POINTER,
	button: 0,
	position: ORIGIN,
};

const sent: Record<
	Column,
	{ readonly event: BrnResizableEvent<Panel, Handle>; readonly context?: Partial<typeof context> }
> = {
	measured: { event: { type: 'measured', groupSize: brnPx(800) } },
	'panel-rendered': { event: { type: 'panel-rendered' } },
	'panel-removed': { event: { type: 'panel-removed', panel: 'b' } },
	'layout-resolved': { event: { type: 'layout-resolved', layout: MOVED_LAYOUT } },
	'pointer-entered': { event: { type: 'pointer-entered', handle: HANDLE } },
	'pointer-left': { event: { type: 'pointer-left', handle: HANDLE } },
	'pointer-pressed': { event: pressed },
	'pointer-pressed/secondary-button': { event: { ...pressed, button: 2 } },
	'pointer-pressed/inert-handle': { event: pressed, context: { inert: [HANDLE] } },
	'pointer-moved': {
		event: { type: 'pointer-moved', handle: HANDLE, pointerId: POINTER, position: brnPx(600), pivots: [0, 1] },
	},
	'pointer-released': { event: { type: 'pointer-released', handle: HANDLE, pointerId: POINTER } },
	'pointer-released/layout-changed': {
		event: { type: 'pointer-released', handle: HANDLE, pointerId: POINTER },
		context: { layout: MOVED_LAYOUT },
	},
	'key-pressed': { event: { type: 'key-pressed', handle: HANDLE, key: 'ArrowRight', pivots: [0, 1] } },
	'key-pressed/inert-handle': {
		event: { type: 'key-pressed', handle: HANDLE, key: 'ArrowRight', pivots: [0, 1] },
		context: { inert: [HANDLE] },
	},
	'cycle-key-pressed': { event: { type: 'cycle-key-pressed', handle: HANDLE, direction: 'forward' } },
	'cycle-key-pressed/inert-handle': {
		event: { type: 'cycle-key-pressed', handle: HANDLE, direction: 'forward' },
		context: { disabled: true },
	},
	'handle-double-clicked': { event: { type: 'handle-double-clicked', handle: HANDLE, pivots: [0, 1] } },
	'program-layout': { event: { type: 'program-layout', layout: MOVED_LAYOUT } },
	'program-resize': { event: { type: 'program-resize', index: 0, size: 60 } },
	'program-collapse': { event: { type: 'program-collapse', index: 0 } },
	'program-expand': { event: { type: 'program-expand', index: 0 } },
};

const PRESS: Outcome = ['dragging', 'capture-pointer', 'focus-handle', 'drag-started', 'consume-event'];
const RESOLVED: Outcome = ['idle', 'report-layout', 'complete-layout', 'panel-resized', 'panel-resized'];

const table: Record<Row, Record<Column, Outcome>> = {
	idle: {
		measured: ['idle'],
		'panel-rendered': ['idle'],
		'panel-removed': ['idle'],
		'layout-resolved': RESOLVED,
		'pointer-entered': ['hovering'],
		'pointer-left': ['idle'],
		'pointer-pressed': PRESS,
		'pointer-pressed/secondary-button': ['idle'],
		'pointer-pressed/inert-handle': ['idle'],
		'pointer-moved': ['idle'],
		'pointer-released': ['idle'],
		'pointer-released/layout-changed': ['idle'],
		'key-pressed': ['idle', 'consume-event'],
		'key-pressed/inert-handle': ['idle'],
		'cycle-key-pressed': ['idle', 'focus-handle', 'consume-event'],
		'cycle-key-pressed/inert-handle': ['idle'],
		'handle-double-clicked': ['idle'],
		'program-layout': ['idle'],
		'program-resize': ['idle'],
		'program-collapse': ['idle'],
		'program-expand': ['idle'],
	},
	hovering: {
		measured: ['hovering'],
		'panel-rendered': ['hovering'],
		'panel-removed': ['hovering'],
		'layout-resolved': ['hovering', 'report-layout', 'complete-layout', 'panel-resized', 'panel-resized'],
		'pointer-entered': ['hovering'],
		'pointer-left': ['idle'],
		'pointer-pressed': PRESS,
		'pointer-pressed/secondary-button': ['hovering'],
		'pointer-pressed/inert-handle': ['hovering'],
		'pointer-moved': ['hovering'],
		'pointer-released': ['hovering'],
		'pointer-released/layout-changed': ['hovering'],
		'key-pressed': ['hovering', 'consume-event'],
		'key-pressed/inert-handle': ['hovering'],
		'cycle-key-pressed': ['hovering', 'focus-handle', 'consume-event'],
		'cycle-key-pressed/inert-handle': ['hovering'],
		'handle-double-clicked': ['hovering'],
		'program-layout': ['hovering'],
		'program-resize': ['hovering'],
		'program-collapse': ['hovering'],
		'program-expand': ['hovering'],
	},
	dragging: {
		measured: ['dragging'],
		'panel-rendered': ['dragging'],
		'panel-removed': ['dragging'],
		'layout-resolved': ['dragging', 'report-layout', 'panel-resized', 'panel-resized'],
		'pointer-entered': ['dragging'],
		'pointer-left': ['dragging'],
		'pointer-pressed': ['dragging'],
		'pointer-pressed/secondary-button': ['dragging'],
		'pointer-pressed/inert-handle': ['dragging'],
		'pointer-moved': ['dragging'],
		'pointer-released': ['hovering', 'release-pointer', 'drag-ended', 'consume-event'],
		'pointer-released/layout-changed': [
			'hovering',
			'release-pointer',
			'drag-ended',
			'complete-layout',
			'consume-event',
		],
		'key-pressed': ['dragging', 'consume-event'],
		'key-pressed/inert-handle': ['dragging'],
		'cycle-key-pressed': ['dragging', 'focus-handle', 'consume-event'],
		'cycle-key-pressed/inert-handle': ['dragging'],
		'handle-double-clicked': ['dragging'],
		'program-layout': ['dragging'],
		'program-resize': ['dragging'],
		'program-collapse': ['dragging'],
		'program-expand': ['dragging'],
	},
};

describe('resizable transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		for (const column of Object.keys(table[row]) as Column[]) {
			test(`${row} × ${column}`, () => {
				const input = sent[column];
				const step = nextBrnResizableState(start(row), input.event, { ...context, ...input.context });
				const outcome: Outcome = [step.state.interaction.kind, ...step.commands.map((command) => command.type)];
				expect(outcome).toEqual(table[row][column]);
			});
		}
	}

	test('a press with another pointer than the drag is ignored while dragging', () => {
		const step = nextBrnResizableState(start('dragging'), { ...pressed, pointerId: 2 }, context);
		expect(step.state.interaction).toEqual(interactions.dragging);
		expect(step.commands).toEqual([]);
	});

	test('focus cycling moves to the next handle and wraps backwards to the last one', () => {
		const forward = nextBrnResizableState(start('idle'), sent['cycle-key-pressed'].event, context);
		expect(forward.commands[0]).toEqual({ type: 'focus-handle', handle: OTHER_HANDLE });
		const backward = nextBrnResizableState(
			start('idle'),
			{ type: 'cycle-key-pressed', handle: HANDLE, direction: 'backward' },
			context,
		);
		expect(backward.commands[0]).toEqual({ type: 'focus-handle', handle: OTHER_HANDLE });
	});

	test('a controlled input is recorded once seen, and a changed one keeps the layout it produced', () => {
		const unseen = brnInitialResizableState<Panel, Handle>(brnPx(1000));
		const first = nextBrnResizableState(unseen, { type: 'panel-rendered' }, context);
		expect(first.state.input).toEqual({ kind: 'seen', value: context.input });
		expect(first.state.layouts).toEqual([]);

		const same = nextBrnResizableState(first.state, { type: 'panel-rendered' }, context);
		expect(same.state).toBe(first.state);

		const changed = { ...context, input: [60, 40], layout: MOVED_LAYOUT };
		const next = nextBrnResizableState(first.state, { type: 'panel-rendered' }, changed);
		expect(next.state.input).toEqual({ kind: 'seen', value: changed.input });
		expect(next.state.layouts).toEqual([{ key: 'a,b', layout: MOVED_LAYOUT }]);
	});

	test('a resolved layout equal to the reported one emits nothing', () => {
		const step = nextBrnResizableState(start('idle'), { type: 'layout-resolved', layout: LAYOUT }, context);
		expect(step.commands).toEqual([]);
	});
});
