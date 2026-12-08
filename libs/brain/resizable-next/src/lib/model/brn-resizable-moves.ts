import { brnLayoutKey, brnWithStoredLayout } from './brn-resizable-derived';
import {
	brnAdjustLayoutByDelta,
	type BrnLayout,
	brnLayoutsEqual,
	type BrnPanelConstraints,
	type BrnResizeTrigger,
	brnValidLayoutOr,
} from './brn-resizable-layout';
import {
	type BrnPivots,
	type BrnResizableCommand,
	type BrnResizableContext,
	type BrnResizableEvent,
	type BrnResizableState,
	type BrnResizableStep,
} from './brn-resizable-model';

export type State<Panel, Handle> = BrnResizableState<Panel, Handle>;
export type Context<Panel, Handle> = BrnResizableContext<Panel, Handle>;
export type Command<Handle> = BrnResizableCommand<Handle>;
export type Step<Panel, Handle> = BrnResizableStep<Panel, Handle>;
export type Event<Panel, Handle> = BrnResizableEvent<Panel, Handle>;

export function stay<Panel, Handle>(state: State<Panel, Handle>): Step<Panel, Handle> {
	return { state, commands: [] };
}

export function consumed<Panel, Handle>(
	state: State<Panel, Handle>,
	commands: readonly Command<Handle>[] = [],
): Step<Panel, Handle> {
	return { state, commands: [...commands, { type: 'consume-event' }] };
}

export function blocked<Panel, Handle>(context: Context<Panel, Handle>, handle: Handle): boolean {
	return context.disabled || context.inert.includes(handle);
}

export function valuesOf<Panel, Handle>(context: Context<Panel, Handle>, layout: BrnLayout): readonly number[] {
	return context.constraints.map((panel) => layout[panel.panelId] ?? 0);
}

export function withLayout<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
	layout: BrnLayout,
): State<Panel, Handle> {
	if (brnLayoutsEqual(layout, context.layout)) return state;
	return { ...state, layouts: brnWithStoredLayout(state.layouts, brnLayoutKey(context.constraints), layout) };
}

export function adjust<Panel, Handle>(
	context: Context<Panel, Handle>,
	delta: number,
	pivots: BrnPivots,
	trigger: BrnResizeTrigger,
	initial: BrnLayout,
): BrnLayout {
	const adjusted = brnAdjustLayoutByDelta({
		delta,
		initialLayout: initial,
		prevLayout: context.layout,
		panelConstraints: context.constraints,
		pivotIndices: pivots,
		trigger,
	});
	return brnValidLayoutOr(adjusted, context.constraints, context.layout);
}

export function validPivots<Panel, Handle>(context: Context<Panel, Handle>, pivots: BrnPivots): boolean {
	const [first, second] = pivots;
	return first >= 0 && second > first && second < context.constraints.length;
}

export function axisSign<Panel, Handle>(context: Context<Panel, Handle>): number {
	return context.orientation === 'horizontal' && context.direction === 'rtl' ? -1 : 1;
}

export function constraintsAt<Panel, Handle>(
	context: Context<Panel, Handle>,
	index: number,
): BrnPanelConstraints | null {
	return context.constraints[index] ?? null;
}

export function brnResizePanel<Panel, Handle>(
	state: State<Panel, Handle>,
	context: Context<Panel, Handle>,
	index: number,
	size: number,
): State<Panel, Handle> {
	const panel = constraintsAt(context, index);
	if (panel === null || context.constraints.length < 2) return state;
	const current = context.layout[panel.panelId] ?? 0;
	if (size === current) return state;
	const last = index === context.constraints.length - 1;
	const pivots: BrnPivots = last ? [index - 1, index] : [index, index + 1];
	const delta = last ? current - size : size - current;
	return withLayout(state, context, adjust(context, delta, pivots, 'imperative-api', context.layout));
}
