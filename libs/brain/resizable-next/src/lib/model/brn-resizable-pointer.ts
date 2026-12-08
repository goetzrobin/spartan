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
	type Live,
	sameRegion,
	sceneOf,
	stay,
	type Step,
	usable,
	withLayout,
} from './brn-resizable-moves';

type Moved<Panel, Handle> = Extract<Event<Panel, Handle>, { type: 'pointer-moved' }>;

export function edgeOf(delta: number): BrnCursorEdge {
	return delta < 0 ? 'min' : 'max';
}

function hoverOn<Panel, Handle>(
	live: Live<Panel, Handle>,
	interaction: BrnResizableInteraction<Panel, Handle>,
): Step<Panel, Handle> {
	return stay(live.interaction === interaction ? live : { ...live, interaction });
}

function hoverAt<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
	event: Moved<Panel, Handle>,
): Step<Panel, Handle> {
	const region = usable(context, event.region);
	const interaction = live.interaction;
	if (region === null) return hoverOn(live, { kind: 'idle' });
	if (interaction.kind === 'hovering' && sameRegion(interaction.region, region)) return stay(live);
	return hoverOn(live, { kind: 'hovering', region });
}

export function pointerMoved<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
	event: Moved<Panel, Handle>,
): Step<Panel, Handle> {
	const drag = live.interaction;
	switch (drag.kind) {
		case 'idle':
		case 'hovering': {
			return hoverAt(live, context, event);
		}
		case 'dragging': {
			const scene = sceneOf(live, context);
			const pivots = brnPivotsOf(scene.known, drag.region);
			if (drag.pointerId !== event.pointerId || pivots === null || live.groupSize <= 0) return stay(live);
			const moved = ((event.position - drag.origin) / live.groupSize) * BRN_LAYOUT_TOTAL;
			const current = currentLayout(live);
			const layout = adjust(scene, current, moved * pivots.sign, pivots.indices, 'pointer', drag.startLayout);
			const stuck = brnLayoutsEqual(layout, current) && moved !== 0;
			const edge = stuck ? edgeOf(moved) : 'none';
			const next = edge === drag.edge ? live : { ...live, interaction: { ...drag, edge } };
			return stay(withLayout(next, scene, layout));
		}
	}
}

export function pointerLeft<Panel, Handle>(live: Live<Panel, Handle>): Step<Panel, Handle> {
	switch (live.interaction.kind) {
		case 'idle':
		case 'dragging': {
			return stay(live);
		}
		case 'hovering': {
			return stay({ ...live, interaction: { kind: 'idle' } });
		}
	}
}

export function pointerPressed<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'pointer-pressed' }>,
): Step<Panel, Handle> {
	const region = usable(context, event.region);
	if (region === null || event.button !== BRN_RESIZABLE_PRIMARY_BUTTON) return stay(live);
	switch (live.layout.kind) {
		case 'unmeasured': {
			return stay(live);
		}
		case 'resolved': {
			break;
		}
	}
	const focus: readonly Command<Handle>[] =
		region.handle === null ? [] : [{ type: 'focus-handle', handle: region.handle }];
	switch (live.interaction.kind) {
		case 'idle':
		case 'hovering': {
			return consumed(
				{
					...live,
					interaction: {
						kind: 'dragging',
						region,
						pointerId: event.pointerId,
						origin: event.position,
						startLayout: currentLayout(live),
						edge: 'none',
					},
				},
				[{ type: 'capture-pointer', pointerId: event.pointerId }, ...focus, { type: 'drag-started' }],
			);
		}
		case 'dragging': {
			return stay(live);
		}
	}
}

function ended<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
	startLayout: BrnLayout,
): readonly Command<Handle>[] {
	const layout = currentLayout(live);
	const changed = !brnLayoutsEqual(layout, startLayout);
	return [{ type: 'drag-ended' }, ...(changed ? completion(sceneOf(live, context), context, layout) : [])];
}

export function pointerReleased<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'pointer-released' }>,
): Step<Panel, Handle> {
	const drag = live.interaction;
	switch (drag.kind) {
		case 'idle':
		case 'hovering': {
			return stay(live);
		}
		case 'dragging': {
			if (drag.pointerId !== event.pointerId) return stay(live);
			const region = usable(context, event.region);
			const next: Live<Panel, Handle> = {
				...live,
				interaction: region === null ? { kind: 'idle' } : { kind: 'hovering', region },
			};
			return consumed(next, [
				{ type: 'release-pointer', pointerId: drag.pointerId },
				...ended(next, context, drag.startLayout),
			]);
		}
	}
}

export function pointerLost<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
	pointerId: number,
): Step<Panel, Handle> {
	const drag = live.interaction;
	switch (drag.kind) {
		case 'idle':
		case 'hovering': {
			return stay(live);
		}
		case 'dragging': {
			if (drag.pointerId !== pointerId) return stay(live);
			const next: Live<Panel, Handle> = { ...live, interaction: { kind: 'idle' } };
			return stay(next, ended(next, context, drag.startLayout));
		}
	}
}
