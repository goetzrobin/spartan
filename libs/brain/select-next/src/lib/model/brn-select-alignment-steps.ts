import { brnListHighlightAt } from '@spartan-ng/brain/core/pure';
import {
	type BrnSelectAlignment,
	brnSelectAlignedResize,
	brnSelectAlignmentPlacement,
	brnSelectAlignmentPlan,
} from './brn-select-alignment';
import { brnSelectAlignsItemWithTrigger, brnSelectAnchor } from './brn-select-derived';
import { brnSelectHighlightTo } from './brn-select-highlight';
import { brnSelectListIsSource, brnSelectListSourceOf } from './brn-select-list-part';
import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectOpen,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { brnSelectArrowsOf } from './brn-select-scroll';
import { brnSelectHasValue } from './brn-select-selection';

type Open<Key, Value, List> = BrnSelectOpen<Key, Value, List>;
type Commands<Key, Value, List, Cause> = readonly BrnSelectCommand<Key, Value, List, Cause>[];
type Aligning<Key, Value, List, Cause> = Extract<
	BrnSelectEvent<Key, Value, List, Cause>,
	{
		readonly type:
			| 'popup-positioned'
			| 'alignment-measured'
			| 'alignment-sized'
			| 'list-measured'
			| 'aligned-scroll-measured'
			| 'aligned-list-settled';
	}
>;

export function brnSelectAlignmentCleared<Key, Value, List, Cause>(
	state: BrnSelectLive<Key, Value, List>,
): Commands<Key, Value, List, Cause> {
	switch (state.kind) {
		case 'closed': {
			return [];
		}
		case 'open':
		case 'closing': {
			switch (state.alignment.kind) {
				case 'pending':
				case 'refused': {
					return [];
				}
				case 'sizing':
				case 'placed': {
					return [{ type: 'clear-alignment' }];
				}
			}
		}
	}
}

function alignedText<Key, Value, List>(state: Open<Key, Value, List>, context: BrnSelectContext<Value>): Key | null {
	const anchor = brnSelectAnchor(state, context);
	if (anchor !== null || brnSelectHasValue(state.value, context)) return anchor;
	return state.entries[0]?.key ?? null;
}

function placed<Key, Value, List, Cause>(
	state: Open<Key, Value, List>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	const seeds =
		context.highlightItemOnHover && brnSelectAnchor(state, context) === null && state.highlight.kind === 'none';
	if (!seeds) return brnSelectStepped(state);
	const seeded = brnSelectHighlightTo<Key, Value, List, Cause>(
		state,
		brnListHighlightAt(state.entries, 0, 'none'),
		'none',
		context,
	);
	return brnSelectStepped(seeded.state, seeded.commands);
}

function sized<Key, Value, List, Cause>(
	state: Open<Key, Value, List>,
	event: Extract<Aligning<Key, Value, List, Cause>, { readonly type: 'alignment-sized' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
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
				{ type: 'clear-alignment' },
				{ type: 'measure-list', source },
			]);
		}
		case 'placed': {
			const alignment: BrnSelectAlignment = { kind: 'placed', edge: placement.edge, grows: placement.grows };
			const seeded = placed<Key, Value, List, Cause>({ ...state, alignment }, context);
			return brnSelectStepped(seeded.state, [
				{ type: 'place-aligned-popup', source, pin: placement.pin, originY: placement.originY },
				...seeded.commands,
			]);
		}
	}
}

function measured<Key, Value, List, Cause>(
	state: Open<Key, Value, List>,
	event: Extract<Aligning<Key, Value, List, Cause>, { readonly type: 'list-measured' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	if (!brnSelectListIsSource(state.list, event.source)) return brnSelectIgnored(state);
	const arrows = brnSelectArrowsOf(event.metrics, context.scrollEdgeTolerancePx);
	if (!brnSelectAlignsItemWithTrigger(state, context)) return brnSelectStepped({ ...state, arrows });
	switch (state.alignment.kind) {
		case 'pending':
		case 'sizing': {
			return brnSelectIgnored(state);
		}
		case 'refused': {
			return brnSelectStepped({ ...state, arrows });
		}
		case 'placed': {
			if (!state.alignment.grows || state.alignment.edge === 'offset') return brnSelectStepped({ ...state, arrows });
			return brnSelectStepped(state, [{ type: 'measure-aligned-scroll', source: event.source }]);
		}
	}
}

function scrolled<Key, Value, List, Cause>(
	state: Open<Key, Value, List>,
	event: Extract<Aligning<Key, Value, List, Cause>, { readonly type: 'aligned-scroll-measured' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	const { alignment } = state;
	if (!brnSelectListIsSource(state.list, event.source)) return brnSelectIgnored(state);
	if (alignment.kind !== 'placed' || !alignment.grows || alignment.edge === 'offset') return brnSelectIgnored(state);
	const tolerance = context.scrollEdgeTolerancePx;
	const resize = brnSelectAlignedResize(alignment.edge, event.scroll, tolerance);
	return brnSelectStepped({ ...state, alignment: { ...alignment, grows: resize.grows } }, [
		{ type: 'resize-aligned-popup', source: event.source, height: resize.height, scroll: resize.scroll, tolerance },
	]);
}

export function brnSelectAligning<Key, Value, List, Cause>(
	state: Open<Key, Value, List>,
	event: Aligning<Key, Value, List, Cause>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	const pending = brnSelectAlignsItemWithTrigger(state, context) && state.alignment.kind === 'pending';
	switch (event.type) {
		case 'popup-positioned': {
			if (!pending) return brnSelectIgnored(state);
			return brnSelectStepped(state, [{ type: 'measure-alignment', text: alignedText(state, context) }]);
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
