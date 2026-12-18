import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEvent,
	type BrnSelectOpen,
	type BrnSelectStep,
	brnSelectUnchanged,
} from './brn-select-model';
import {
	brnSelectArrowsOf,
	brnSelectAtScrollEdge,
	brnSelectNormalizedScroll,
	brnSelectScrollTarget,
} from './brn-select-scroll';

type Open<Key, Value> = BrnSelectOpen<Key, Value>;
type Commands<Key, Value> = readonly BrnSelectCommand<Key, Value>[];
type Tick<Key, Value> = Extract<BrnSelectEvent<Key, Value>, { readonly type: 'scroll-tick-elapsed' }>;

function withCommands<Key, Value>(state: Open<Key, Value>, commands: Commands<Key, Value>): BrnSelectStep<Key, Value> {
	return { ...brnSelectUnchanged(state), commands };
}

export function brnSelectScrollTicked<Key, Value>(
	state: Open<Key, Value>,
	event: Tick<Key, Value>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value> {
	if (state.autoScroll === null) return brnSelectUnchanged(state);
	const tolerance = context.scrollEdgeTolerancePx;
	const { measure } = event;
	const top = brnSelectNormalizedScroll(measure.scrollTop, measure.maxScrollTop, tolerance);
	const snap: Commands<Key, Value> = top === measure.scrollTop ? [] : [{ type: 'scroll-list', top }];
	const unhighlight: BrnSelectCommand<Key, Value> = { type: 'highlight-item', key: null, reason: 'none' };
	const measured: Open<Key, Value> = { ...state, arrows: brnSelectArrowsOf(measure, tolerance) };
	if (brnSelectAtScrollEdge(measure, state.autoScroll, tolerance)) {
		return withCommands({ ...measured, autoScroll: null }, [unhighlight, ...snap]);
	}
	const scroll: Commands<Key, Value> =
		measure.items.length === 0
			? snap
			: [{ type: 'scroll-list', top: brnSelectScrollTarget(measure, state.autoScroll, tolerance) }];
	return withCommands(measured, [
		unhighlight,
		...scroll,
		{ type: 'start-timer', timer: 'scroll-tick', ms: context.scrollTickMs },
	]);
}

export function brnSelectPointed<Key, Value>(
	state: Open<Key, Value>,
	event: Extract<
		BrnSelectEvent<Key, Value>,
		{ readonly type: 'arrow-hovered' | 'arrow-left' | 'list-scrolled' | 'popup-aligned' | 'alignment-refused' }
	>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value> {
	switch (event.type) {
		case 'list-scrolled': {
			return brnSelectUnchanged({ ...state, arrows: brnSelectArrowsOf(event.metrics, context.scrollEdgeTolerancePx) });
		}
		case 'arrow-hovered': {
			if (!event.moved || state.autoScroll !== null) return brnSelectUnchanged(state);
			return withCommands({ ...state, autoScroll: event.direction }, [
				{ type: 'highlight-item', key: null, reason: 'none' },
				{ type: 'start-timer', timer: 'scroll-tick', ms: context.scrollTickMs },
			]);
		}
		case 'arrow-left': {
			if (state.autoScroll === null) return brnSelectUnchanged(state);
			return withCommands({ ...state, autoScroll: null }, [{ type: 'cancel-timer', timer: 'scroll-tick' }]);
		}
		case 'popup-aligned': {
			const first = state.entries[0];
			const seeds = context.highlightItemOnHover && state.anchor === null && !event.highlighted;
			return seeds && first !== undefined
				? withCommands(state, [{ type: 'highlight-item', key: first.key, reason: 'none' }])
				: brnSelectUnchanged(state);
		}
		case 'alignment-refused': {
			return brnSelectUnchanged({ ...state, alignment: 'trigger' });
		}
	}
}
