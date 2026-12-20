import { brnSelectUnhighlighted } from './brn-select-highlight';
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

type Open<Key, Value, List, Mark, Part> = BrnSelectOpen<Key, Value, List, Mark, Part>;
type Commands<Key, Value, List, Mark, Part, Cause> = readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[];
type Tick<Key, Value, List, Mark, Part> = Extract<
	BrnSelectEvent<Key, Value, List, Mark, Part, unknown>,
	{ readonly type: 'scroll-tick-elapsed' }
>;

export function brnSelectScrollTicked<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	event: Tick<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (state.autoScroll === null) return brnSelectIgnored(state);
	const tolerance = context.scrollEdgeTolerancePx;
	const { measure } = event;
	if (measure === null) return brnSelectStepped({ ...state, autoScroll: null });
	const top = brnSelectNormalizedScroll(measure.scrollTop, measure.maxScrollTop, tolerance);
	const snap: Commands<Key, Value, List, Mark, Part, Cause> =
		top === measure.scrollTop ? [] : [{ type: 'scroll-list', top }];
	const dark = brnSelectUnhighlighted<Key, Value, List, Mark, Part, Cause>(state, context);
	const measured: Open<Key, Value, List, Mark, Part> = { ...dark.state, arrows: brnSelectArrowsOf(measure, tolerance) };
	if (brnSelectAtScrollEdge(measure, state.autoScroll.direction, tolerance)) {
		return brnSelectStepped({ ...measured, autoScroll: null }, [...dark.commands, ...snap]);
	}
	const scroll: Commands<Key, Value, List, Mark, Part, Cause> =
		measure.items.length === 0
			? snap
			: [{ type: 'scroll-list', top: brnSelectScrollTarget(measure, state.autoScroll, tolerance) }];
	return brnSelectStepped(measured, [
		...dark.commands,
		...scroll,
		{ type: 'start-timer', timer: 'scroll-tick', ms: context.scrollTickMs },
	]);
}

export function brnSelectPointed<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	event: Extract<
		BrnSelectEvent<Key, Value, List, Mark, Part, Cause>,
		{ readonly type: 'arrow-hovered' | 'arrow-left' }
	>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (event.type) {
		case 'arrow-hovered': {
			if (!event.moved || state.autoScroll !== null) return brnSelectIgnored(state);
			const dark = brnSelectUnhighlighted<Key, Value, List, Mark, Part, Cause>(state, context);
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
	}
}
