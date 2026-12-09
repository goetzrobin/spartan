import type { BrnOrientation, BrnTextDirection } from '@spartan-ng/brain/core';
import { brnInteractionOf, type BrnKnownPanel, brnKnownPanels, brnResolvedLayout } from './brn-resizable-derived';
import {
	brnAdjustLayoutByDelta,
	type BrnLayout,
	brnLayoutsEqual,
	type BrnPanelConstraints,
	type BrnResizeTrigger,
	brnValidLayoutOr,
} from './brn-resizable-layout';
import type {
	BrnGroupOptions,
	BrnPivots,
	BrnResizableCommand,
	BrnResizableContext,
	BrnResizableDecision,
	BrnResizableEvent,
	BrnResizableInteraction,
	BrnResizableLive,
	BrnResizableState,
	BrnSeparation,
} from './brn-resizable-model';
import { brnLayoutKey, brnSavedKey, brnWithStoredLayout } from './brn-resizable-resolution';

export type Live<Panel, Handle> = BrnResizableLive<Panel, Handle>;
export type State<Panel, Handle> = BrnResizableState<Panel, Handle>;
export type Context<Handle> = BrnResizableContext<Handle>;
export type Command<Handle> = BrnResizableCommand<Handle>;
export interface Step<Panel, Handle> {
	readonly state: State<Panel, Handle>;
	readonly commands: readonly Command<Handle>[];
	readonly result: BrnResizableDecision;
}
export type Event<Panel, Handle> = BrnResizableEvent<Panel, Handle>;

export interface Scene<Panel> {
	readonly known: readonly BrnKnownPanel<Panel>[];
	readonly constraints: readonly BrnPanelConstraints[];
}

export function sceneOf<Panel, Handle>(live: Live<Panel, Handle>): Scene<Panel> {
	const known = brnKnownPanels(live);
	return { known, constraints: known.map((entry) => entry.constraints) };
}

export function stay<Panel, Handle>(
	state: State<Panel, Handle>,
	commands: readonly Command<Handle>[] = [],
	result: BrnResizableDecision = 'ignored',
): Step<Panel, Handle> {
	return { state, commands, result };
}

export function consumed<Panel, Handle>(
	state: State<Panel, Handle>,
	commands: readonly Command<Handle>[] = [],
): Step<Panel, Handle> {
	return { state, commands, result: 'consumed' };
}

export function blocked<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Handle>,
	handle: Handle | null,
): boolean {
	return live.options.disabled || (handle !== null && context.inert.includes(handle));
}

export function usable<Panel, Handle>(
	live: Live<Panel, Handle>,
	context: Context<Handle>,
	region: BrnSeparation<Panel, Handle> | null,
): BrnSeparation<Panel, Handle> | null {
	return region === null || blocked(live, context, region.handle) ? null : region;
}

export function sameRegion<Panel, Handle>(
	first: BrnSeparation<Panel, Handle>,
	second: BrnSeparation<Panel, Handle>,
): boolean {
	return first.handle === second.handle && first.panels[0] === second.panels[0] && first.panels[1] === second.panels[1];
}

export function valuesOf(constraints: readonly BrnPanelConstraints[], layout: BrnLayout): readonly number[] {
	return constraints.map((panel) => layout[panel.panelId] ?? 0);
}

export function currentLayout<Panel, Handle>(live: Live<Panel, Handle>): BrnLayout {
	return brnResolvedLayout(live.layout);
}

export function interactionOf<Panel, Handle>(live: Live<Panel, Handle>): BrnResizableInteraction<Panel, Handle> {
	return brnInteractionOf(live.layout);
}

export function withInteraction<Panel, Handle>(
	live: Live<Panel, Handle>,
	interaction: BrnResizableInteraction<Panel, Handle>,
): Live<Panel, Handle> {
	switch (live.layout.kind) {
		case 'unmeasured': {
			return live;
		}
		case 'resolved': {
			if (live.layout.interaction === interaction) return live;
			return { ...live, layout: { ...live.layout, interaction } };
		}
	}
}

export function withLayout<Panel, Handle>(
	live: Live<Panel, Handle>,
	scene: Scene<Panel>,
	layout: BrnLayout,
): Live<Panel, Handle> {
	switch (live.layout.kind) {
		case 'unmeasured': {
			return live;
		}
		case 'resolved': {
			if (brnLayoutsEqual(layout, live.layout.layout)) return live;
			const key = brnLayoutKey(scene.constraints.map((panel) => panel.panelId));
			return {
				...live,
				layout: { ...live.layout, layout },
				layouts: brnWithStoredLayout(live.layouts, key, layout),
			};
		}
	}
}

export function completion<Panel>(
	scene: Scene<Panel>,
	options: BrnGroupOptions,
	layout: BrnLayout,
): readonly Command<never>[] {
	const values = valuesOf(scene.constraints, layout);
	const key = brnSavedKey(
		options,
		scene.constraints.map((panel) => panel.panelId),
	);
	const saved: readonly Command<never>[] = key === null ? [] : [{ type: 'save-layout', key, layout }];
	return [{ type: 'complete-layout', values }, ...saved];
}

export function adjust<Panel>(
	scene: Scene<Panel>,
	current: BrnLayout,
	delta: number,
	pivots: BrnPivots,
	trigger: BrnResizeTrigger,
	initial: BrnLayout,
): BrnLayout {
	const adjusted = brnAdjustLayoutByDelta({
		delta,
		initialLayout: initial,
		prevLayout: current,
		panelConstraints: scene.constraints,
		pivotIndices: pivots,
		trigger,
	});
	return brnValidLayoutOr(adjusted, scene.constraints, current);
}

export function axisSign(orientation: BrnOrientation, direction: BrnTextDirection): number {
	return orientation === 'horizontal' && direction === 'rtl' ? -1 : 1;
}

export function indexOf<Panel>(scene: Scene<Panel>, panel: Panel): number | null {
	const index = scene.known.findIndex((entry) => entry.panel === panel);
	return index < 0 ? null : index;
}

export function resizeAt<Panel, Handle>(
	live: Live<Panel, Handle>,
	scene: Scene<Panel>,
	index: number,
	size: number,
): Live<Panel, Handle> {
	const panel = scene.constraints[index];
	if (panel === undefined || scene.constraints.length < 2) return live;
	const layout = currentLayout(live);
	const current = layout[panel.panelId] ?? 0;
	if (size === current) return live;
	const last = index === scene.constraints.length - 1;
	const pivots: BrnPivots = last ? [index - 1, index] : [index, index + 1];
	const delta = last ? current - size : size - current;
	return withLayout(live, scene, adjust(scene, layout, delta, pivots, 'imperative-api', layout));
}
