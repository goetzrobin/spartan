import { type BrnFocusDirection, type BrnPivots, type BrnResizeKey } from './brn-resizable-model';
import { BRN_LAYOUT_TOTAL, brnLayoutNumbersEqual } from './brn-resizable-numbers';

import {
	adjust,
	axisSign,
	blocked,
	brnResizePanel,
	constraintsAt,
	consumed,
	type Context,
	type Event,
	type State,
	stay,
	type Step,
	validPivots,
	withLayout,
} from './brn-resizable-moves';

export function keyDelta<Panel, Handle>(context: Context<Panel, Handle>, key: Exclude<BrnResizeKey, 'Enter'>): number {
	const step = context.keyboardStep * axisSign(context);
	switch (key) {
		case 'ArrowLeft': {
			return context.orientation === 'horizontal' ? -step : 0;
		}
		case 'ArrowRight': {
			return context.orientation === 'horizontal' ? step : 0;
		}
		case 'ArrowUp': {
			return context.orientation === 'vertical' ? -context.keyboardStep : 0;
		}
		case 'ArrowDown': {
			return context.orientation === 'vertical' ? context.keyboardStep : 0;
		}
		case 'Home': {
			return -BRN_LAYOUT_TOTAL;
		}
		case 'End': {
			return BRN_LAYOUT_TOTAL;
		}
	}
}

export function toggleCollapse<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
	pivots: BrnPivots,
): State<Panel, Handle> {
	const panel = constraintsAt(context, pivots[0]);
	if (!panel?.collapsible) return state;
	const size = context.layout[panel.panelId] ?? 0;
	const collapsed = brnLayoutNumbersEqual(size, panel.collapsedSize);
	const target = collapsed ? (state.expanded[panel.panelId] ?? panel.minSize) : panel.collapsedSize;
	const expanded = collapsed ? state.expanded : { ...state.expanded, [panel.panelId]: size };
	const layout = adjust(context, target - size, pivots, 'keyboard', context.layout);
	return withLayout({ ...state, expanded }, context, layout);
}

export function keyPressed<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'key-pressed' }>,
): Step<Panel, Handle> {
	const { key, pivots } = event;
	if (blocked(context, event.handle)) return stay(state);
	if (!validPivots(context, pivots)) return consumed(state);
	if (key === 'Enter') return consumed(toggleCollapse(state, context, pivots));
	const delta = keyDelta(context, key);
	if (delta === 0) return consumed(state);
	return consumed(withLayout(state, context, adjust(context, delta, pivots, 'keyboard', context.layout)));
}

export function focusCycled<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
	handle: Handle,
	direction: BrnFocusDirection,
): Step<Panel, Handle> {
	const index = context.handles.indexOf(handle);
	if (blocked(context, handle) || index < 0) return stay(state);
	const count = context.handles.length;
	const offset = direction === 'forward' ? 1 : count - 1;
	const next = context.handles[(index + offset) % count] ?? handle;
	return consumed(state, [{ type: 'focus-handle', handle: next }]);
}

export function doubleClicked<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
	handle: Handle,
	pivots: BrnPivots,
): State<Panel, Handle> {
	if (blocked(context, handle) || !validPivots(context, pivots)) return state;
	const index = pivots.find((pivot) => constraintsAt(context, pivot)?.defaultSize != null);
	const size = index === undefined ? null : (constraintsAt(context, index)?.defaultSize ?? null);
	if (index === undefined || size === null) return state;
	return brnResizePanel(state, context, index, size);
}
