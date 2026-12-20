import { brnListHighlightAt } from '@spartan-ng/brain/core/pure';
import {
	type BrnSelectAlignedGrowth,
	type BrnSelectAlignment,
	brnSelectAlignedResize,
	brnSelectAlignmentPlacement,
	brnSelectAlignmentPlan,
} from './brn-select-alignment';
import { brnSelectAnchor } from './brn-select-derived';
import { brnSelectHighlightTo } from './brn-select-highlight';
import { brnSelectListIsSource, brnSelectListSourceOf } from './brn-select-list-part';
import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectOpen,
	type BrnSelectStep,
	type BrnSelectTextSlot,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { brnSelectArrowsOf } from './brn-select-scroll';
import { brnSelectHasValue } from './brn-select-selection';

type Open<Key, Value, List, Mark, Part> = BrnSelectOpen<Key, Value, List, Mark, Part>;
type Commands<Key, Value, List, Mark, Part, Cause> = readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[];
type Aligning<Key, Value, List, Mark, Part, Cause> = Extract<
	BrnSelectEvent<Key, Value, List, Mark, Part, Cause>,
	{
		readonly type:
			| 'popup-positioned'
			| 'alignment-measured'
			| 'alignment-sized'
			| 'alignment-unmeasurable'
			| 'list-measured'
			| 'aligned-scroll-measured'
			| 'aligned-list-settled';
	}
>;

export function brnSelectAlignmentCleared<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
): Commands<Key, Value, List, Mark, Part, Cause> {
	switch (state.kind) {
		case 'closed': {
			return [];
		}
		case 'open':
		case 'closing': {
			switch (state.alignment.kind) {
				case 'anchored':
				case 'pending':
				case 'refused': {
					return [];
				}
				case 'sizing': {
					return [{ type: 'clear-alignment', source: brnSelectListSourceOf(state.list), overflow: [] }];
				}
				case 'placed': {
					const { overflow } = state.alignment;
					return [{ type: 'clear-alignment', source: brnSelectListSourceOf(state.list), overflow }];
				}
			}
		}
	}
}

function alignedText<Key, Value, List, Mark, Part>(
	state: Open<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectTextSlot<Key, Part> | null {
	const anchor = brnSelectAnchor(state, context);
	const first = brnSelectHasValue(state.value, context) ? null : (state.entries[0]?.key ?? null);
	return state.parts.texts.find((slot) => slot.key === (anchor ?? first)) ?? null;
}

function placed<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const seeds =
		context.highlightItemOnHover && brnSelectAnchor(state, context) === null && state.highlight.kind === 'none';
	if (!seeds) return brnSelectStepped(state);
	const seeded = brnSelectHighlightTo<Key, Value, List, Mark, Part, Cause>(
		state,
		brnListHighlightAt(state.entries, 0, 'none'),
		'none',
		context,
	);
	return brnSelectStepped(seeded.state, seeded.commands);
}

function sized<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	event: Extract<Aligning<Key, Value, List, Mark, Part, Cause>, { readonly type: 'alignment-sized' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (state.alignment.kind !== 'sizing') return brnSelectIgnored(state);
	const source = brnSelectListSourceOf(state.list);
	const placement = brnSelectAlignmentPlacement(
		state.alignment.plan,
		event.maxScrollTop,
		context.scrollEdgeTolerancePx,
	);
	switch (placement.kind) {
		case 'refused': {
			return brnSelectStepped({ ...state, alignment: { kind: 'refused' } }, [
				{ type: 'clear-alignment', source, overflow: event.overflow },
				{ type: 'release-placement' },
				{ type: 'measure-list', source },
			]);
		}
		case 'placed': {
			const { growth } = placement;
			const alignment: BrnSelectAlignment = { kind: 'placed', growth, overflow: event.overflow };
			const seeded = placed<Key, Value, List, Mark, Part, Cause>({ ...state, alignment }, context);
			return brnSelectStepped(seeded.state, [
				{ type: 'place-aligned-popup', source, pin: placement.pin, originY: placement.originY },
				...seeded.commands,
				{ type: 'measure-list', source },
			]);
		}
	}
}

function measured<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	event: Extract<Aligning<Key, Value, List, Mark, Part, Cause>, { readonly type: 'list-measured' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (!brnSelectListIsSource(state.list, event.source)) return brnSelectIgnored(state);
	const arrows = brnSelectArrowsOf(event.metrics, context.scrollEdgeTolerancePx);
	switch (state.alignment.kind) {
		case 'pending':
		case 'sizing': {
			return brnSelectIgnored(state);
		}
		case 'anchored':
		case 'refused': {
			return brnSelectStepped({ ...state, arrows });
		}
		case 'placed': {
			switch (state.alignment.growth.kind) {
				case 'fixed': {
					return brnSelectStepped({ ...state, arrows });
				}
				case 'growing': {
					return brnSelectStepped(state, [{ type: 'measure-aligned-scroll', source: event.source }]);
				}
			}
		}
	}
}

function scrolled<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	event: Extract<Aligning<Key, Value, List, Mark, Part, Cause>, { readonly type: 'aligned-scroll-measured' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const { alignment } = state;
	if (!brnSelectListIsSource(state.list, event.source)) return brnSelectIgnored(state);
	if (alignment.kind !== 'placed' || alignment.growth.kind !== 'growing') return brnSelectIgnored(state);
	const tolerance = context.scrollEdgeTolerancePx;
	const resize = brnSelectAlignedResize(alignment.growth.edge, event.scroll, tolerance);
	const growth: BrnSelectAlignedGrowth = resize.grows ? alignment.growth : { kind: 'fixed' };
	return brnSelectStepped({ ...state, alignment: { ...alignment, growth } }, [
		{ type: 'resize-aligned-popup', source: event.source, height: resize.height, scroll: resize.scroll, tolerance },
	]);
}

export function brnSelectAligning<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	event: Aligning<Key, Value, List, Mark, Part, Cause>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const pending = state.alignment.kind === 'pending';
	switch (event.type) {
		case 'popup-positioned': {
			if (!pending) return brnSelectIgnored(state);
			return brnSelectStepped(state, [
				{ type: 'reset-popup-origin' },
				{ type: 'measure-alignment', value: state.parts.value, text: alignedText(state, context) },
			]);
		}
		case 'alignment-measured': {
			if (!pending) return brnSelectIgnored(state);
			const plan = brnSelectAlignmentPlan(event.measure);
			const { left, height, marginTop, marginBottom } = plan;
			return brnSelectStepped({ ...state, alignment: { kind: 'sizing', plan } }, [
				{ type: 'size-aligned-popup', left, height, marginTop, marginBottom },
			]);
		}
		case 'alignment-sized': {
			return sized(state, event, context);
		}
		case 'alignment-unmeasurable': {
			const measuring = pending || state.alignment.kind === 'sizing';
			if (!measuring) return brnSelectIgnored(state);
			return brnSelectStepped({ ...state, alignment: { kind: 'refused' } }, [
				...brnSelectAlignmentCleared<Key, Value, List, Mark, Part, Cause>(state),
				{ type: 'release-placement' },
				{ type: 'measure-list', source: brnSelectListSourceOf(state.list) },
			]);
		}
		case 'list-measured': {
			return measured(state, event, context);
		}
		case 'aligned-scroll-measured': {
			return scrolled(state, event, context);
		}
		case 'aligned-list-settled': {
			if (!brnSelectListIsSource(state.list, event.source)) return brnSelectIgnored(state);
			return brnSelectStepped({
				...state,
				arrows: brnSelectArrowsOf(event.metrics, context.scrollEdgeTolerancePx),
			});
		}
	}
}
