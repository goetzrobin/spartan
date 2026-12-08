import { brnLayoutKey, brnPanelSizeReport, brnWithStoredLayout } from './brn-resizable-derived';
import { type BrnLayout, brnLayoutsEqual, brnValidateLayout } from './brn-resizable-layout';
import { type BrnResizableInteraction } from './brn-resizable-model';

import { doubleClicked, focusCycled, keyPressed } from './brn-resizable-keyboard';
import {
	brnResizePanel,
	type Command,
	constraintsAt,
	type Context,
	type Event,
	type State,
	stay,
	type Step,
	valuesOf,
	withLayout,
} from './brn-resizable-moves';
import { hovered, pointerMoved, pointerPressed, pointerReleased } from './brn-resizable-pointer';
export { brnResizePanel } from './brn-resizable-moves';
export { brnSeparatorState } from './brn-resizable-pointer';

export const BRN_MIN_EXPANDED_SIZE = 1;

function collapsePanel<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
	index: number,
): State<Panel, Handle> {
	const panel = constraintsAt(context, index);
	if (!panel?.collapsible) return state;
	const size = context.layout[panel.panelId] ?? 0;
	if (size === panel.collapsedSize) return state;
	const remembered = { ...state, expanded: { ...state.expanded, [panel.panelId]: size } };
	return brnResizePanel(remembered, context, index, panel.collapsedSize);
}

function expandPanel<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
	index: number,
): State<Panel, Handle> {
	const panel = constraintsAt(context, index);
	if (!panel?.collapsible) return state;
	const size = context.layout[panel.panelId] ?? 0;
	if (size !== panel.collapsedSize) return state;
	const target = state.expanded[panel.panelId] ?? panel.minSize;
	return brnResizePanel(state, context, index, target === 0 ? BRN_MIN_EXPANDED_SIZE : target);
}

function layoutRequested<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
	layout: BrnLayout,
): State<Panel, Handle> {
	if (state.groupSize <= 0) return state;
	const validation = brnValidateLayout(layout, context.constraints);
	switch (validation.kind) {
		case 'valid': {
			return withLayout(state, context, validation.layout);
		}
		case 'invalid': {
			return state;
		}
	}
}

function sameReport(layout: BrnLayout, reported: BrnLayout): boolean {
	const ids = Object.keys(layout);
	const reportedIds = Object.keys(reported);
	return brnLayoutsEqual(layout, reported) && ids.every((id, index) => reportedIds[index] === id);
}

function completesOnReport<Handle>(interaction: BrnResizableInteraction<Handle>): boolean {
	switch (interaction.kind) {
		case 'idle':
		case 'hovering': {
			return true;
		}
		case 'dragging': {
			return false;
		}
	}
}

function layoutResolved<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
	layout: BrnLayout,
): Step<Panel, Handle> {
	if (sameReport(layout, state.reported)) return stay(state);
	const values = valuesOf(context, layout);
	const resized = context.constraints.flatMap((panel): Command<Handle>[] => {
		const size = layout[panel.panelId];
		const previous = state.reported[panel.panelId];
		if (size === undefined || size === previous) return [];
		return [
			{
				type: 'panel-resized',
				panelId: panel.panelId,
				size: brnPanelSizeReport(size, state.groupSize),
				previous: previous === undefined ? null : brnPanelSizeReport(previous, state.groupSize),
			},
		];
	});
	const completed: readonly Command<Handle>[] = completesOnReport(state.interaction)
		? [{ type: 'complete-layout', layout, values }]
		: [];
	return {
		state: { ...state, reported: layout },
		commands: [{ type: 'report-layout', values }, ...completed, ...resized],
	};
}

function absorbInput<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
): State<Panel, Handle> {
	const seen = { kind: 'seen', value: context.input } as const;
	switch (state.input.kind) {
		case 'unseen': {
			return { ...state, input: seen };
		}
		case 'seen': {
			if (state.input.value === context.input) return state;
			if (Object.keys(context.layout).length === 0) return { ...state, input: seen };
			const key = brnLayoutKey(context.constraints);
			return { ...state, layouts: brnWithStoredLayout(state.layouts, key, context.layout), input: seen };
		}
	}
}

export function nextBrnResizableState<Panel, Handle>(
	current: State<Panel, Handle>,
	event: Event<Panel, Handle>,
	context: Context<Panel, Handle>,
): Step<Panel, Handle> {
	const state = absorbInput(current, context);
	switch (event.type) {
		case 'measured': {
			return stay(state.groupSize === event.groupSize ? state : { ...state, groupSize: event.groupSize });
		}
		case 'panel-rendered': {
			return stay(state);
		}
		case 'panel-removed': {
			return stay({
				...state,
				removed: [...state.removed.filter((panel) => context.panels.includes(panel)), event.panel],
			});
		}
		case 'layout-resolved': {
			return layoutResolved(state, context, event.layout);
		}
		case 'pointer-entered': {
			return hovered(state, event.handle, true);
		}
		case 'pointer-left': {
			return hovered(state, event.handle, false);
		}
		case 'pointer-pressed': {
			return pointerPressed(state, context, event);
		}
		case 'pointer-moved': {
			return pointerMoved(state, context, event);
		}
		case 'pointer-released': {
			return pointerReleased(state, context, event);
		}
		case 'key-pressed': {
			return keyPressed(state, context, event);
		}
		case 'cycle-key-pressed': {
			return focusCycled(state, context, event.handle, event.direction);
		}
		case 'handle-double-clicked': {
			return stay(doubleClicked(state, context, event.handle, event.pivots));
		}
		case 'program-layout': {
			return stay(layoutRequested(state, context, event.layout));
		}
		case 'program-resize': {
			return stay(brnResizePanel(state, context, event.index, event.size));
		}
		case 'program-collapse': {
			return stay(collapsePanel(state, context, event.index));
		}
		case 'program-expand': {
			return stay(expandPanel(state, context, event.index));
		}
	}
}
