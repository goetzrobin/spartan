import type { BrnMessageScrollerMode, BrnMessageScrollerScrollable } from './brn-message-scroller-model';

export type BrnMessageScrollerFollowObservation =
	'reached-end-with-auto-scroll' | 'reached-end' | 'scrolled-away' | 'none';

export type BrnMessageScrollerFollowOutcome = 'follow' | 'release' | 'stay';

export interface BrnMessageScrollerFollowFacts {
	readonly edges: BrnMessageScrollerScrollable;
	readonly scrolledUp: boolean;
	readonly autoScroll: boolean;
	readonly autoscrolling: boolean;
}

export function brnMessageScrollerObserveFollow(
	facts: BrnMessageScrollerFollowFacts,
): BrnMessageScrollerFollowObservation {
	if (!facts.edges.end) return facts.autoScroll ? 'reached-end-with-auto-scroll' : 'reached-end';
	return facts.scrolledUp && !facts.autoscrolling ? 'scrolled-away' : 'none';
}

function freeScrolling(observation: BrnMessageScrollerFollowObservation): BrnMessageScrollerFollowOutcome {
	switch (observation) {
		case 'reached-end-with-auto-scroll': {
			return 'follow';
		}
		case 'reached-end':
		case 'scrolled-away':
		case 'none': {
			return 'stay';
		}
	}
}

function atBottom(observation: BrnMessageScrollerFollowObservation): BrnMessageScrollerFollowOutcome {
	switch (observation) {
		case 'scrolled-away': {
			return 'release';
		}
		case 'reached-end-with-auto-scroll':
		case 'reached-end':
		case 'none': {
			return 'stay';
		}
	}
}

export function brnMessageScrollerFollowOutcome<Part>(
	kind: BrnMessageScrollerMode<Part>['kind'],
	observation: BrnMessageScrollerFollowObservation,
): BrnMessageScrollerFollowOutcome {
	switch (kind) {
		case 'following-bottom':
		case 'pinned-bottom': {
			return atBottom(observation);
		}
		case 'free-scrolling': {
			return freeScrolling(observation);
		}
		case 'free-over-released-room':
		case 'anchored-to-message':
		case 'settling-jump': {
			return 'stay';
		}
	}
}
