import type { BrnCursorEdge } from './brn-resizable-cursor';
import { brnLayoutsEqual } from './brn-resizable-layout';
import { BRN_RESIZABLE_PRIMARY_BUTTON } from './brn-resizable-model';
import { BRN_LAYOUT_TOTAL } from './brn-resizable-numbers';

import {
	adjust,
	axisSign,
	blocked,
	type Command,
	consumed,
	type Context,
	type Event,
	type State,
	stay,
	type Step,
	validPivots,
	valuesOf,
	withLayout,
} from './brn-resizable-moves';

export function pointerPressed<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'pointer-pressed' }>,
): Step<Panel, Handle> {
	if (blocked(context, event.handle) || event.button !== BRN_RESIZABLE_PRIMARY_BUTTON) return stay(state);
	const commands: Command<Handle>[] = [
		{ type: 'capture-pointer', handle: event.handle, pointerId: event.pointerId },
		{ type: 'focus-handle', handle: event.handle },
	];
	switch (state.interaction.kind) {
		case 'idle':
		case 'hovering': {
			return {
				state: {
					...state,
					interaction: {
						kind: 'dragging',
						handle: event.handle,
						pointerId: event.pointerId,
						origin: event.position,
						startLayout: context.layout,
						edge: 'none',
					},
				},
				commands: [...commands, { type: 'drag-started' }, { type: 'consume-event' }],
			};
		}
		case 'dragging': {
			return stay(state);
		}
	}
}

export function edgeOf(delta: number): BrnCursorEdge {
	return delta < 0 ? 'min' : 'max';
}

export function pointerMoved<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'pointer-moved' }>,
): Step<Panel, Handle> {
	const drag = state.interaction;
	switch (drag.kind) {
		case 'idle':
		case 'hovering': {
			return stay(state);
		}
		case 'dragging': {
			if (drag.handle !== event.handle || drag.pointerId !== event.pointerId) return stay(state);
			if (state.groupSize <= 0 || !validPivots(context, event.pivots)) return stay(state);
			const delta = (((event.position - drag.origin) * axisSign(context)) / state.groupSize) * BRN_LAYOUT_TOTAL;
			const layout = adjust(context, delta, event.pivots, 'pointer', drag.startLayout);
			const stuck = brnLayoutsEqual(layout, context.layout) && delta !== 0;
			const edge = stuck ? edgeOf(delta) : 'none';
			return stay(withLayout({ ...state, interaction: { ...drag, edge } }, context, layout));
		}
	}
}

export function pointerReleased<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'pointer-released' }>,
): Step<Panel, Handle> {
	const drag = state.interaction;
	switch (drag.kind) {
		case 'idle':
		case 'hovering': {
			return stay(state);
		}
		case 'dragging': {
			if (drag.handle !== event.handle || drag.pointerId !== event.pointerId) return stay(state);
			const changed = !brnLayoutsEqual(context.layout, drag.startLayout);
			const completed: readonly Command<Handle>[] = changed
				? [{ type: 'complete-layout', layout: context.layout, values: valuesOf(context, context.layout) }]
				: [];
			return consumed({ ...state, interaction: { kind: 'hovering', handle: drag.handle } }, [
				{ type: 'release-pointer', handle: drag.handle, pointerId: drag.pointerId },
				{ type: 'drag-ended' },
				...completed,
			]);
		}
	}
}

export function hovered<Panel, Handle>(
	state: State<Panel, Handle>,
	handle: Handle,
	inside: boolean,
): Step<Panel, Handle> {
	const interaction = state.interaction;
	switch (interaction.kind) {
		case 'idle': {
			return inside ? stay({ ...state, interaction: { kind: 'hovering', handle } }) : stay(state);
		}
		case 'hovering': {
			if (inside) return stay({ ...state, interaction: { kind: 'hovering', handle } });
			return interaction.handle === handle ? stay({ ...state, interaction: { kind: 'idle' } }) : stay(state);
		}
		case 'dragging': {
			return stay(state);
		}
	}
}

export function brnSeparatorState<Panel, Handle>(
	state: State<Panel, Handle>,
	handle: Handle,
): 'inactive' | 'hover' | 'active' {
	const interaction = state.interaction;
	switch (interaction.kind) {
		case 'idle': {
			return 'inactive';
		}
		case 'hovering': {
			return interaction.handle === handle ? 'hover' : 'inactive';
		}
		case 'dragging': {
			return interaction.handle === handle ? 'active' : 'inactive';
		}
	}
}
