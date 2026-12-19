import { brnListHighlightAt } from '@spartan-ng/brain/core/pure';
import { brnSelectAnchor } from './brn-select-derived';
import { brnSelectHighlightTo, brnSelectUnhighlighted } from './brn-select-highlight';
import { brnSelectListIsSource } from './brn-select-list-part';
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
	const dark = brnSelectUnhighlighted<Key, Value, Cause>(state, context);
	const measured: Open<Key, Value> = { ...dark.state, arrows: brnSelectArrowsOf(measure, tolerance) };
	if (brnSelectAtScrollEdge(measure, state.autoScroll.direction, tolerance)) {
		return brnSelectStepped({ ...measured, autoScroll: null }, [...dark.commands, ...snap]);
	}
	const scroll: Commands<Key, Value, Cause> =
		measure.items.length === 0
			? snap
			: [{ type: 'scroll-list', top: brnSelectScrollTarget(measure, state.autoScroll, tolerance) }];
	return brnSelectStepped(measured, [
		...dark.commands,
		...scroll,
		{ type: 'start-timer', timer: 'scroll-tick', ms: context.scrollTickMs },
	]);
}

export function brnSelectPointed<Key, Value, Cause>(
	state: Open<Key, Value>,
	event: Extract<
		BrnSelectEvent<Key, Value, Cause>,
		{ readonly type: 'arrow-hovered' | 'arrow-left' | 'list-measured' | 'popup-aligned' | 'alignment-refused' }
	>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	switch (event.type) {
		case 'list-measured': {
			if (!brnSelectListIsSource(state.list, event.source)) return brnSelectIgnored(state);
			return brnSelectStepped({ ...state, arrows: brnSelectArrowsOf(event.metrics, context.scrollEdgeTolerancePx) });
		}
		case 'arrow-hovered': {
			if (!event.moved || state.autoScroll !== null) return brnSelectIgnored(state);
			const dark = brnSelectUnhighlighted<Key, Value, Cause>(state, context);
			const autoScroll = { direction: event.direction, arrowHeight: event.arrowHeight };
			return brnSelectStepped({ ...dark.state, autoScroll }, [
				...dark.commands,
				{ type: 'start-timer', timer: 'scroll-tick', ms: context.scrollTickMs },
			]);
		}
		case 'arrow-left': {
			if (state.autoScroll === null) return brnSelectIgnored(state);
			return brnSelectStepped({ ...state, autoScroll: null }, [{ type: 'cancel-timer', timer: 'scroll-tick' }]);
		}
		case 'popup-aligned': {
			const seeds =
				context.highlightItemOnHover && brnSelectAnchor(state, context) === null && state.highlight.kind === 'none';
			if (!seeds) return brnSelectStepped(state);
			const seeded = brnSelectHighlightTo<Key, Value, Cause>(
				state,
				brnListHighlightAt(state.entries, 0, 'none'),
				'none',
				context,
			);
			return brnSelectStepped(seeded.state, seeded.commands);
		}
		case 'alignment-refused': {
			return brnSelectStepped({ ...state, alignmentRefused: true });
		}
	}
}
