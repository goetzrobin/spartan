import {
	BRN_MESSAGE_SCROLLER_NO_EDGES,
	BRN_MESSAGE_SCROLLER_NO_VISIBILITY,
	type BrnMessageScrollerEdge,
	type BrnMessageScrollerScrollable,
	type BrnMessageScrollerState,
	type BrnMessageScrollerVisibilityState,
} from './brn-message-scroller-model';

export function brnMessageScrollerScrollable<Part, Watch>(
	state: BrnMessageScrollerState<Part, Watch>,
): BrnMessageScrollerScrollable {
	return state.kind === 'destroyed' ? BRN_MESSAGE_SCROLLER_NO_EDGES : state.scrollable;
}

export function brnMessageScrollerVisibility<Part, Watch>(
	state: BrnMessageScrollerState<Part, Watch>,
): BrnMessageScrollerVisibilityState {
	if (state.kind === 'destroyed' || state.visibility.kind === 'off') return BRN_MESSAGE_SCROLLER_NO_VISIBILITY;
	return state.visibility.published;
}

export function brnMessageScrollerAutoscrolling<Part, Watch>(state: BrnMessageScrollerState<Part, Watch>): boolean {
	return state.kind !== 'destroyed' && state.autoscrolling.kind === 'on';
}

export function brnMessageScrollerScrollableAttribute(scrollable: BrnMessageScrollerScrollable): string | null {
	const edges = [scrollable.start ? 'start' : null, scrollable.end ? 'end' : null].filter((edge) => edge !== null);
	return edges.length === 0 ? null : edges.join(' ');
}

export function brnMessageScrollerEdgeActive(
	scrollable: BrnMessageScrollerScrollable,
	edge: BrnMessageScrollerEdge,
): boolean {
	return edge === 'start' ? scrollable.start : scrollable.end;
}

export function brnMessageScrollerDefaultLabel(edge: BrnMessageScrollerEdge): string {
	return edge === 'end' ? 'Scroll to end' : 'Scroll to start';
}

export function brnMessageScrollerPainted<Part, Watch>(state: BrnMessageScrollerState<Part, Watch>): boolean {
	return state.kind === 'destroyed' || state.painted;
}

export function brnMessageScrollerPendingScroll<Part, Watch>(state: BrnMessageScrollerState<Part, Watch>): boolean {
	return (
		state.kind !== 'destroyed' && state.opening.kind === 'pending' && state.settings.defaultScrollPosition !== 'start'
	);
}
