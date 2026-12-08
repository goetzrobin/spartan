import { brnPivotsOf } from './brn-resizable-derived';
import type { BrnFocusDirection, BrnOrientedPivots, BrnResizeKey } from './brn-resizable-model';
import { BRN_LAYOUT_TOTAL, brnLayoutNumbersEqual } from './brn-resizable-numbers';

import {
	adjust,
	axisSign,
	blocked,
	consumed,
	type Context,
	currentLayout,
	type Event,
	type Live,
	resizeAt,
	type Scene,
	sceneOf,
	stay,
	type Step,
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

function toggleCollapse<Panel, Handle>(
	live: Live<Panel, Handle>,
	scene: Scene<Panel>,
	pivots: BrnOrientedPivots,
): Live<Panel, Handle> {
	const panel = scene.constraints[pivots.primary];
	if (!panel?.collapsible) return live;
	const layout = currentLayout(live);
	const size = layout[panel.panelId] ?? 0;
	const collapsed = brnLayoutNumbersEqual(size, panel.collapsedSize);
	const target = collapsed ? (live.expanded[panel.panelId] ?? panel.minSize) : panel.collapsedSize;
	const expanded = collapsed ? live.expanded : { ...live.expanded, [panel.panelId]: size };
	const delta = (target - size) * pivots.sign;
	return withLayout({ ...live, expanded }, scene, adjust(scene, layout, delta, pivots.indices, 'keyboard', layout));
}

export function keyPressed<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'key-pressed' }>,
): Step<Panel, Handle> {
	if (blocked(context, event.handle) || live.layout.kind === 'unmeasured') return stay(live);
	const scene = sceneOf(live, context);
	const pivots = brnPivotsOf(scene.known, event.around);
	if (pivots === null) return consumed(live);
	if (event.key === 'Enter') return consumed(toggleCollapse(live, scene, pivots));
	const delta = keyDelta(context, event.key);
	if (delta === 0) return consumed(live);
	const layout = currentLayout(live);
	const adjusted = adjust(scene, layout, delta * pivots.sign, pivots.indices, 'keyboard', layout);
	return consumed(withLayout(live, scene, adjusted));
}

export function focusCycled<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
	handle: Handle,
	direction: BrnFocusDirection,
): Step<Panel, Handle> {
	const index = context.handles.indexOf(handle);
	if (blocked(context, handle) || index < 0) return stay(live);
	const count = context.handles.length;
	const offset = direction === 'forward' ? 1 : count - 1;
	const next = context.handles[(index + offset) % count] ?? handle;
	return consumed(live, [{ type: 'focus-handle', handle: next }]);
}

export function doubleClicked<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'handle-double-clicked' }>,
): Live<Panel, Handle> {
	if (blocked(context, event.handle)) return live;
	const scene = sceneOf(live, context);
	const pivots = brnPivotsOf(scene.known, event.around);
	if (pivots === null) return live;
	const [first, second] = pivots.indices;
	const order = pivots.primary === first ? [first, second] : [second, first];
	const index = order.find((pivot) => scene.constraints[pivot]?.defaultSize != null);
	const size = index === undefined ? null : (scene.constraints[index]?.defaultSize ?? null);
	if (index === undefined || size === null) return live;
	return resizeAt(live, scene, index, size);
}
