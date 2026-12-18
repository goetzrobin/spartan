import { brnSelectAnchor } from './brn-select-derived';
import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEvent,
	type BrnSelectOpen,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import {
	brnSelectArrowsOf,
	brnSelectAtScrollEdge,
	brnSelectNormalizedScroll,
	brnSelectScrollTarget,
} from './brn-select-scroll';

type Open<Key, Value> = BrnSelectOpen<Key, Value>;
type Commands<Key, Value, Cause> = readonly BrnSelectCommand<Key, Value, Cause>[];
type Tick<Key, Value> = Extract<BrnSelectEvent<Key, Value, unknown>, { readonly type: 'scroll-tick-elapsed' }>;

export function brnSelectScrollTicked<Key, Value, Cause>(
	state: Open<Key, Value>,
	event: Tick<Key, Value>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	if (state.autoScroll === null) return brnSelectIgnored(state);
	const tolerance = context.scrollEdgeTolerancePx;
	const { measure } = event;
	if (measure === null) return brnSelectStepped({ ...state, autoScroll: null });
	const top = brnSelectNormalizedScroll(measure.scrollTop, measure.maxScrollTop, tolerance);
	const snap: Commands<Key, Value, Cause> = top === measure.scrollTop ? [] : [{ type: 'scroll-list', top }];
	const unhighlight: BrnSelectCommand<Key, Value, Cause> = { type: 'highlight-item', key: null, reason: 'none' };
	const measured: Open<Key, Value> = { ...state, arrows: brnSelectArrowsOf(measure, tolerance) };
	if (brnSelectAtScrollEdge(measure, state.autoScroll, tolerance)) {
		return brnSelectStepped({ ...measured, autoScroll: null }, [unhighlight, ...snap]);
	}
	const scroll: Commands<Key, Value, Cause> =
		measure.items.length === 0
			? snap
			: [{ type: 'scroll-list', top: brnSelectScrollTarget(measure, state.autoScroll, tolerance) }];
	return brnSelectStepped(measured, [
		unhighlight,
		...scroll,
		{ type: 'start-timer', timer: 'scroll-tick', ms: context.scrollTickMs },
	]);
}

export function brnSelectPointed<Key, Value, Cause>(
	state: Open<Key, Value>,
	event: Extract<
		BrnSelectEvent<Key, Value, Cause>,
		{ readonly type: 'arrow-hovered' | 'arrow-left' | 'list-scrolled' | 'popup-aligned' | 'alignment-refused' }
	>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	switch (event.type) {
		case 'list-scrolled': {
			return brnSelectStepped({ ...state, arrows: brnSelectArrowsOf(event.metrics, context.scrollEdgeTolerancePx) });
		}
		case 'arrow-hovered': {
			if (!event.moved || state.autoScroll !== null) return brnSelectIgnored(state);
			return brnSelectStepped({ ...state, autoScroll: event.direction }, [
				{ type: 'highlight-item', key: null, reason: 'none' },
				{ type: 'start-timer', timer: 'scroll-tick', ms: context.scrollTickMs },
			]);
		}
		case 'arrow-left': {
			if (state.autoScroll === null) return brnSelectIgnored(state);
			return brnSelectStepped({ ...state, autoScroll: null }, [{ type: 'cancel-timer', timer: 'scroll-tick' }]);
		}
		case 'popup-aligned': {
			const first = state.entries[0];
			const seeds = context.highlightItemOnHover && brnSelectAnchor(state, context) === null && !event.highlighted;
			return seeds && first !== undefined
				? brnSelectStepped(state, [{ type: 'highlight-item', key: first.key, reason: 'none' }])
				: brnSelectStepped(state);
		}
		case 'alignment-refused': {
			return brnSelectStepped({ ...state, alignmentRefused: true });
		}
	}
}
