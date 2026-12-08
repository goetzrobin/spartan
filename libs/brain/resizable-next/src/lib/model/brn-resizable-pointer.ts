import type { BrnCursorEdge } from './brn-resizable-cursor';
import { brnPivotsOf } from './brn-resizable-derived';
import { type BrnLayout, brnLayoutsEqual } from './brn-resizable-layout';
import { BRN_RESIZABLE_PRIMARY_BUTTON, type BrnResizableInteraction } from './brn-resizable-model';
import { BRN_LAYOUT_TOTAL } from './brn-resizable-numbers';

import {
	adjust,
	type Command,
	completion,
	consumed,
	type Context,
	currentLayout,
	type Event,
	interactionOf,
	type Live,
	sameRegion,
	sceneOf,
	stay,
	type Step,
	usable,
	withInteraction,
	withLayout,
} from './brn-resizable-moves';

type Moved<Panel, Handle> = Extract<Event<Panel, Handle>, { type: 'pointer-moved' }>;

export function edgeOf(delta: number): BrnCursorEdge {
	return delta < 0 ? 'min' : 'max';
}

function hoverAt<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Handle>,
	event: Moved<Panel, Handle>,
): Step<Panel, Handle> {
	const region = usable(live, context, event.region);
	const interaction = interactionOf(live);
	if (region === null) return stay(withInteraction(live, { kind: 'idle' }));
	if (interaction.kind === 'hovering' && sameRegion(interaction.region, region)) return stay(live);
	return stay(withInteraction(live, { kind: 'hovering', region }));
}

export function pointerMoved<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Handle>,
	event: Moved<Panel, Handle>,
): Step<Panel, Handle> {
	const drag = interactionOf(live);
	switch (drag.kind) {
		case 'idle':
		case 'hovering': {
			return hoverAt(live, context, event);
		}
		case 'dragging': {
			const scene = sceneOf(live);
			const pivots = brnPivotsOf(scene.known, drag.region);
			if (drag.pointerId !== event.pointerId || pivots === null || live.groupSize <= 0) return stay(live);
			const moved = ((event.position - drag.origin) / live.groupSize) * BRN_LAYOUT_TOTAL;
			const current = currentLayout(live);
			const layout = adjust(scene, current, moved * pivots.sign, pivots.indices, 'pointer', drag.startLayout);
			const stuck = brnLayoutsEqual(layout, current) && moved !== 0;
			const edge = stuck ? edgeOf(moved) : 'none';
			const next = edge === drag.edge ? live : withInteraction(live, { ...drag, edge });
			return stay(withLayout(next, scene, layout, 'pointer'));
		}
	}
}

export function pointerLeft<Panel, Handle>(live: Live<Panel, Handle>): Step<Panel, Handle> {
	switch (interactionOf(live).kind) {
		case 'idle':
		case 'dragging': {
			return stay(live);
		}
		case 'hovering': {
			return stay(withInteraction(live, { kind: 'idle' }));
		}
	}
}

export function pointerPressed<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'pointer-pressed' }>,
): Step<Panel, Handle> {
	const region = usable(live, context, event.region);
	if (region === null || event.button !== BRN_RESIZABLE_PRIMARY_BUTTON) return stay(live);
	const focus: readonly Command<Handle>[] =
		region.handle === null ? [] : [{ type: 'focus-handle', handle: region.handle }];
	const layout = live.layout;
	switch (layout.kind) {
		case 'unmeasured': {
			return stay(live);
		}
		case 'resolved': {
			switch (layout.interaction.kind) {
				case 'idle':
				case 'hovering': {
					const dragging: BrnResizableInteraction<Panel, Handle> = {
						kind: 'dragging',
						region,
						pointerId: event.pointerId,
						origin: event.position,
						startLayout: layout.layout,
						edge: 'none',
					};
					return consumed(withInteraction(live, dragging), [
						{ type: 'capture-pointer', pointerId: event.pointerId },
						...focus,
						{ type: 'drag-started' },
					]);
				}
				case 'dragging': {
					return stay(live);
				}
			}
		}
	}
}

export function dragEnded<Panel, Handle>(
	live: Live<Panel, Handle>,
	startLayout: BrnLayout,
): readonly Command<Handle>[] {
	const layout = currentLayout(live);
	const changed = !brnLayoutsEqual(layout, startLayout);
	return [{ type: 'drag-ended' }, ...(changed ? completion(sceneOf(live), live.options, layout) : [])];
}

export function pointerReleased<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'pointer-released' }>,
): Step<Panel, Handle> {
	const drag = interactionOf(live);
	switch (drag.kind) {
		case 'idle':
		case 'hovering': {
			return stay(live);
		}
		case 'dragging': {
			if (drag.pointerId !== event.pointerId) return stay(live);
			const region = usable(live, context, event.region);
			const next = withInteraction(live, region === null ? { kind: 'idle' } : { kind: 'hovering', region });
			return consumed(next, [
				{ type: 'release-pointer', pointerId: drag.pointerId },
				...dragEnded(next, drag.startLayout),
			]);
		}
	}
}

export function pointerLost<Panel, Handle>(live: Live<Panel, Handle>, pointerId: number): Step<Panel, Handle> {
	const drag = interactionOf(live);
	switch (drag.kind) {
		case 'idle':
		case 'hovering': {
			return stay(live);
		}
		case 'dragging': {
			if (drag.pointerId !== pointerId) return stay(live);
			const next = withInteraction(live, { kind: 'idle' });
			return stay(next, dragEnded(next, drag.startLayout));
		}
	}
}
