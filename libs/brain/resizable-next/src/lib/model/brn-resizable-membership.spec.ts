import { describe, expect, test } from 'vitest';
import { brnCurrentLayout } from './brn-resizable-derived';
import { harness, METRICS, offsetsOf, panelInputs } from './brn-resizable-harness.test';
import type { BrnResizableState } from './brn-resizable-model';
import { nextBrnResizableState } from './brn-resizable-steps';
import { context, starts } from './brn-resizable-table-fixture.test';

type State = BrnResizableState<string, string>;

function interactionKind(state: State): string {
	if (state.kind === 'destroyed' || state.layout.kind === 'unmeasured') return state.kind;
	return state.layout.interaction.kind;
}

function layoutsOf(state: State): unknown {
	return state.kind === 'live' ? state.layouts : null;
}

describe('pending layout input', () => {
	test('a stale input is not applied again after the panel set changes twice', () => {
		const group = harness([{ panelId: 'a' }, { panelId: 'b' }]);
		group.send({ type: 'layout-input-changed', value: [20, 30, 50] });
		expect(brnCurrentLayout(group.state())).toEqual({ a: 50, b: 50 });
		group.send({
			type: 'panel-added',
			panel: 'c',
			inputs: panelInputs('c'),
			metrics: METRICS,
			offsets: offsetsOf(['a', 'b', 'c']),
		});
		expect(brnCurrentLayout(group.state())).toEqual({ a: 20, b: 30, c: 50 });
		group.send({ type: 'panel-removed', panel: 'c' });
		expect(brnCurrentLayout(group.state())).toEqual({ a: 40, b: 60 });
		group.send({
			type: 'panel-added',
			panel: 'd',
			inputs: panelInputs('d'),
			metrics: METRICS,
			offsets: offsetsOf(['a', 'b', 'd']),
		});
		const layout = brnCurrentLayout(group.state());
		expect(layout).not.toEqual({ a: 20, b: 30, d: 50 });
		expect(layout['a']).toBeCloseTo(26.667, 2);
		expect(layout['b']).toBeCloseTo(40, 2);
		expect(layout['d']).toBeCloseTo(33.333, 2);
	});
});

describe('membership changes during a drag', () => {
	test('a panel joining ends the drag where it is, as upstream remounts the group', () => {
		const step = nextBrnResizableState(
			starts['resolved/dragging'],
			{
				type: 'panel-added',
				panel: 'c',
				inputs: panelInputs('c'),
				metrics: METRICS,
				offsets: offsetsOf(['a', 'b', 'c']),
			},
			context,
		);
		expect(interactionKind(step.state)).toBe('idle');
		expect(step.commands.slice(0, 3)).toEqual([
			{ type: 'release-pointer', pointerId: 1 },
			{ type: 'drag-ended' },
			{ type: 'complete-layout', values: [60, 40] },
		]);
	});

	test('a panel outside the dragged region leaving ends the drag too', () => {
		const three: State = {
			...starts['resolved/dragging'],
			panels: [...starts['resolved/dragging'].panels, { panel: 'c', inputs: panelInputs('c'), metrics: METRICS }],
		};
		const step = nextBrnResizableState(three, { type: 'panel-removed', panel: 'c' }, context);
		expect(interactionKind(step.state)).toBe('idle');
		expect(step.commands.slice(0, 2)).toEqual([{ type: 'release-pointer', pointerId: 1 }, { type: 'drag-ended' }]);
	});

	test('a dragged panel renamed ends the drag, completes the old set and settles the new one', () => {
		const step = nextBrnResizableState(
			starts['resolved/dragging'],
			{ type: 'panel-input-changed', panel: 'a', inputs: panelInputs('renamed') },
			context,
		);
		expect(interactionKind(step.state)).toBe('idle');
		expect(step.commands).toEqual([
			{ type: 'release-pointer', pointerId: 1 },
			{ type: 'drag-ended' },
			{ type: 'complete-layout', values: [60, 40] },
			{ type: 'save-layout', key: 'spartan-resizable:g:a:b', layout: { a: 60, b: 40 } },
			{ type: 'read-layout', key: 'spartan-resizable:g:renamed:b' },
		]);
	});

	test('a dragged panel whose other inputs change keeps the drag', () => {
		const step = nextBrnResizableState(
			starts['resolved/dragging'],
			{ type: 'panel-input-changed', panel: 'a', inputs: panelInputs('a', { maxSize: '90%' }) },
			context,
		);
		expect(interactionKind(step.state)).toBe('dragging');
		expect(step.commands).toEqual([]);
	});

	test('a saved layout read during a drag is cached and does not replace the dragged layout', () => {
		const step = nextBrnResizableState(
			starts['resolved/dragging'],
			{ type: 'layout-loaded', key: 'spartan-resizable:g:a:b', text: '{"a":20,"b":80}' },
			context,
		);
		expect(brnCurrentLayout(step.state)).toEqual({ a: 60, b: 40 });
		expect(interactionKind(step.state)).toBe('dragging');
		expect(step.commands).toEqual([]);
	});
});

describe('one settling path', () => {
	test('a re-validated layout is not recorded as a remembered layout, like a newly settled one', () => {
		const idle = starts['resolved/idle'];
		const changed = nextBrnResizableState(
			idle,
			{
				type: 'panel-input-changed',
				panel: 'a',
				inputs: panelInputs('a', { minSize: '70%' }),
			},
			context,
		);
		expect(brnCurrentLayout(changed.state)).toEqual({ a: 70, b: 30 });
		expect(layoutsOf(changed.state)).toEqual([]);
	});
});
