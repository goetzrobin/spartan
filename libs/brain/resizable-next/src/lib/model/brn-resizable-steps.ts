import { brnLayoutStatesEqual, brnPanelSizeReport, brnResolvedLayout } from './brn-resizable-derived';
import { brnSortByOffset } from './brn-resizable-hit-regions';
import { doubleClicked, focusCycled, keyPressed } from './brn-resizable-keyboard';
import { type BrnLayout, brnLayoutOf, brnValidateLayout } from './brn-resizable-layout';
import type { BrnElementOffset } from './brn-resizable-model';
import {
	type Command,
	completion,
	type Context,
	currentLayout,
	type Event,
	indexOf,
	type Live,
	resizeAt,
	type Scene,
	sceneOf,
	type State,
	stay,
	type Step,
	valuesOf,
	withLayout,
} from './brn-resizable-moves';
import { pointerLeft, pointerLost, pointerMoved, pointerPressed, pointerReleased } from './brn-resizable-pointer';
import { brnRequestedLayout, brnSettledLayout } from './brn-resizable-resolution';

export const BRN_MIN_EXPANDED_SIZE = 1;

function resolved<Panel, Handle>(live: Live<Panel, Handle>, context: Context<Panel, Handle>): Live<Panel, Handle> {
	const scene = sceneOf(live, context);
	if (live.groupSize <= 0 || scene.known.length === 0) return live;
	const requested = brnRequestedLayout(live, context, scene.constraints);
	return {
		...live,
		layout: { kind: 'resolved', layout: brnSettledLayout(requested, scene.constraints, context.input) },
	};
}

function settledMembership<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
): Live<Panel, Handle> {
	const rendered = [...context.environments.keys()];
	const pending =
		rendered.some((panel) => !live.panels.includes(panel)) || live.panels.some((panel) => !rendered.includes(panel));
	return pending ? live : resolved(live, context);
}

function revalidated<Panel, Handle>(live: Live<Panel, Handle>, context: Context<Panel, Handle>): Live<Panel, Handle> {
	switch (live.layout.kind) {
		case 'unmeasured': {
			return resolved(live, context);
		}
		case 'resolved': {
			const scene = sceneOf(live, context);
			const settled = brnSettledLayout(
				brnRequestedLayout(live, context, scene.constraints),
				scene.constraints,
				context.input,
			);
			return withLayout(live, scene, settled);
		}
	}
}

function ordered<Panel>(
	panels: readonly Panel[],
	offsets: readonly BrnElementOffset<Panel>[],
	orientation: 'horizontal' | 'vertical',
): readonly Panel[] {
	const measured = brnSortByOffset(
		orientation,
		offsets.filter((offset) => panels.includes(offset.item)),
	).map((offset) => offset.item);
	return [...measured, ...panels.filter((panel) => !measured.includes(panel))];
}

function withoutPanel<Panel, Handle>(live: Live<Panel, Handle>, panel: Panel): Step<Panel, Handle> {
	const panels = live.panels.filter((candidate) => candidate !== panel);
	const interaction = live.interaction;
	switch (interaction.kind) {
		case 'idle': {
			return stay({ ...live, panels });
		}
		case 'hovering': {
			const touched = interaction.region.panels.includes(panel);
			return stay({ ...live, panels, interaction: touched ? { kind: 'idle' } : interaction });
		}
		case 'dragging': {
			if (!interaction.region.panels.includes(panel)) return stay({ ...live, panels });
			return stay({ ...live, panels, interaction: { kind: 'idle' } }, [
				{ type: 'release-pointer', pointerId: interaction.pointerId },
				{ type: 'drag-ended' },
			]);
		}
	}
}

function requestedLayout<Panel, Handle>(
	live: Live<Panel, Handle>,
	scene: Scene<Panel>,
	layout: BrnLayout,
): Live<Panel, Handle> {
	const validation = brnValidateLayout(layout, scene.constraints);
	switch (validation.kind) {
		case 'valid': {
			return withLayout(live, scene, validation.layout);
		}
		case 'invalid': {
			return live;
		}
	}
}

function inputChanged<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
	value: readonly number[],
): Live<Panel, Handle> {
	const scene = sceneOf(live, context);
	if (value.length !== scene.constraints.length) return live;
	return requestedLayout(live, scene, brnLayoutOf(value, scene.constraints));
}

function collapsed<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
	panel: Panel,
): Live<Panel, Handle> {
	const scene = sceneOf(live, context);
	const index = indexOf(scene, panel);
	const constraints = index === null ? undefined : scene.constraints[index];
	if (index === null || !constraints?.collapsible) return live;
	const size = currentLayout(live)[constraints.panelId] ?? 0;
	if (size === constraints.collapsedSize) return live;
	const remembered = { ...live, expanded: { ...live.expanded, [constraints.panelId]: size } };
	return resizeAt(remembered, scene, index, constraints.collapsedSize);
}

function expanded<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
	panel: Panel,
): Live<Panel, Handle> {
	const scene = sceneOf(live, context);
	const index = indexOf(scene, panel);
	const constraints = index === null ? undefined : scene.constraints[index];
	if (index === null || !constraints?.collapsible) return live;
	const size = currentLayout(live)[constraints.panelId] ?? 0;
	if (size !== constraints.collapsedSize) return live;
	const target = live.expanded[constraints.panelId] ?? constraints.minSize;
	return resizeAt(live, scene, index, target === 0 ? BRN_MIN_EXPANDED_SIZE : target);
}

function resized<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
	panel: Panel,
	size: number,
): Live<Panel, Handle> {
	const scene = sceneOf(live, context);
	const index = indexOf(scene, panel);
	return index === null ? live : resizeAt(live, scene, index, size);
}

function liveStep<Panel, Handle>(
	live: Live<Panel, Handle>,
	event: Event<Panel, Handle>,
	context: Context<Panel, Handle>,
): Step<Panel, Handle> {
	switch (event.type) {
		case 'measured': {
			if (event.groupSize === live.groupSize) return stay(live);
			const measured = { ...live, groupSize: event.groupSize };
			return stay(event.groupSize > 0 ? revalidated(measured, context) : measured);
		}
		case 'panel-added': {
			if (live.panels.includes(event.panel)) return stay(live);
			const panels = ordered([...live.panels, event.panel], event.offsets, context.orientation);
			return stay(settledMembership({ ...live, panels }, context));
		}
		case 'panel-removed': {
			if (!live.panels.includes(event.panel)) return stay(live);
			const step = withoutPanel(live, event.panel);
			return step.state.kind === 'live' ? stay(settledMembership(step.state, context), step.commands) : step;
		}
		case 'panel-input-changed': {
			return stay(live.panels.includes(event.panel) ? revalidated(live, context) : live);
		}
		case 'layout-input-changed': {
			return stay(inputChanged(live, context, event.value));
		}
		case 'destroyed': {
			return stay({ kind: 'destroyed' });
		}
		case 'pointer-moved': {
			return pointerMoved(live, context, event);
		}
		case 'pointer-left': {
			return pointerLeft(live);
		}
		case 'pointer-pressed': {
			return pointerPressed(live, context, event);
		}
		case 'pointer-released': {
			return pointerReleased(live, context, event);
		}
		case 'pointer-cancelled':
		case 'pointer-capture-lost': {
			return pointerLost(live, context, event.pointerId);
		}
		case 'key-pressed': {
			return keyPressed(live, context, event);
		}
		case 'cycle-key-pressed': {
			return focusCycled(live, context, event.handle, event.direction);
		}
		case 'handle-double-clicked': {
			return stay(doubleClicked(live, context, event));
		}
		case 'program-layout': {
			return stay(requestedLayout(live, sceneOf(live, context), event.layout));
		}
		case 'program-resize': {
			return stay(resized(live, context, event.panel, event.size));
		}
		case 'program-collapse': {
			return stay(collapsed(live, context, event.panel));
		}
		case 'program-expand': {
			return stay(expanded(live, context, event.panel));
		}
	}
}

function reports<Panel, Handle>(
	before: Live<Panel, Handle>,
	after: Live<Panel, Handle>,
	context: Context<Panel, Handle>,
): readonly Command<Handle>[] {
	if (after.layout.kind === 'unmeasured' || brnLayoutStatesEqual(before.layout, after.layout)) return [];
	const layout = brnResolvedLayout(after.layout);
	const previous = brnResolvedLayout(before.layout);
	const scene = sceneOf(after, context);
	const changed = scene.constraints.flatMap((panel): Command<Handle>[] => {
		const size = layout[panel.panelId];
		const old = previous[panel.panelId];
		if (size === undefined || size === old) return [];
		return [
			{
				type: 'panel-resized',
				panelId: panel.panelId,
				size: brnPanelSizeReport(size, after.groupSize),
				previous: old === undefined ? null : brnPanelSizeReport(old, after.groupSize),
			},
		];
	});
	const completed = after.interaction.kind === 'dragging' ? [] : completion(scene, context, layout);
	return [{ type: 'report-layout', values: valuesOf(scene.constraints, layout) }, ...completed, ...changed];
}

export function nextBrnResizableState<Panel, Handle>(
	state: State<Panel, Handle>,
	event: Event<Panel, Handle>,
	context: Context<Panel, Handle>,
): Step<Panel, Handle> {
	switch (state.kind) {
		case 'destroyed': {
			return stay(state);
		}
		case 'live': {
			const step = liveStep(state, event, context);
			const after = step.state;
			switch (after.kind) {
				case 'destroyed': {
					return step;
				}
				case 'live': {
					return { ...step, commands: [...step.commands, ...reports(state, after, context)] };
				}
			}
		}
	}
}
