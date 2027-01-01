import {
	brnSelectActivationHeld,
	brnSelectActivationReleased,
	brnSelectEchoEnded,
	brnSelectEchoedKey,
} from './brn-select-activation';
import { brnSelectAligning } from './brn-select-alignment-steps';
import { brnSelectClosesOnWindowResize } from './brn-select-derived';
import { brnSelectItemFocused, brnSelectItemHovered, brnSelectItemsLeft } from './brn-select-highlight';
import {
	brnSelectIndicatorAdded,
	brnSelectIndicatorRemoved,
	brnSelectItemEqualityChanged,
	brnSelectSelectionNoticed,
} from './brn-select-indicators';
import { brnSelectKeyPressed } from './brn-select-keys';
import { brnSelectListPartChanged, brnSelectListed } from './brn-select-list';
import {
	brnSelectIgnored,
	brnSelectStepped,
	type BrnSelectContext,
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectOpen,
	type BrnSelectState,
	type BrnSelectStep,
	type BrnSelectedValue,
} from './brn-select-model';
import {
	brnSelectAutofilled,
	brnSelectItemsMountedInput,
	brnSelectPopupMounted,
	brnSelectTriggerFocused,
} from './brn-select-mounting';
import { brnSelectOpeningSettled, brnSelectValueWhileOpen } from './brn-select-opening-steps';
import { brnSelectOutputReported, brnSelectOutputsLast } from './brn-select-outputs';
import { brnSelectPartRegistered } from './brn-select-parts';
import { brnSelectClosed, brnSelectHidden, brnSelectOpened, brnSelectTimersStopped } from './brn-select-popup';
import {
	BRN_SELECT_UNGUARDED,
	brnSelectItemClicked,
	brnSelectItemDragged,
	brnSelectItemPointerDown,
	brnSelectItemReleased,
} from './brn-select-press';
import { brnSelectFilterStep } from './brn-select-query';
import {
	brnSelectCreated,
	brnSelectFormWritten,
	brnSelectInitialAfterValue,
	brnSelectInitialRewritten,
	brnSelectInitialised,
	brnSelectItemsSettled,
} from './brn-select-reconcile';
import { brnSelectPointed, brnSelectScrollTicked } from './brn-select-scroll-steps';
import { brnSelectTriggerPressed } from './brn-select-trigger-press';
import { brnSelectFocusLeft, brnSelectTypeaheadWithoutSelection } from './brn-select-typing';

type Live<Key, Value, List, Mark, Part> = BrnSelectLive<Key, Value, List, Mark, Part>;
type Open<Key, Value, List, Mark, Part> = BrnSelectOpen<Key, Value, List, Mark, Part>;

function whenOpen<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	step: (open: Open<Key, Value, List, Mark, Part>) => BrnSelectStep<Key, Value, List, Mark, Part, Cause>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.kind) {
		case 'open': {
			return step(state);
		}
		case 'closed':
		case 'closing': {
			return brnSelectIgnored(state);
		}
	}
}

function valueChanged<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	event: Extract<BrnSelectEvent<Key, Value, List, Mark, Part, Cause>, { readonly type: 'value-changed' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (event.value.kind !== state.value.kind) return brnSelectIgnored(state);
	const initial = brnSelectInitialAfterValue(state.initial, state.value, event.value, event.source);
	return valueApplied({ ...state, initial }, event.value, context);
}

function valueApplied<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	value: BrnSelectedValue<Value>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.kind) {
		case 'open': {
			return brnSelectValueWhileOpen(state, value, context);
		}
		case 'closed':
		case 'closing': {
			return brnSelectStepped(brnSelectTypeaheadWithoutSelection({ ...state, value }, context));
		}
	}
}

function keyReleased<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	key: string,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (!brnSelectActivationHeld(state.activation) || (key !== 'Enter' && key !== ' ')) return brnSelectIgnored(state);
	return brnSelectStepped({ ...state, activation: brnSelectActivationReleased(state.activation) });
}

function live<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	event: BrnSelectEvent<Key, Value, List, Mark, Part, Cause>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (event.type) {
		case 'item-added':
		case 'item-changed':
		case 'item-removed': {
			return brnSelectListed(state, event, context);
		}
		case 'indicator-added': {
			return brnSelectIndicatorAdded(state, event.key, event.indicator, context);
		}
		case 'indicator-removed': {
			return brnSelectIndicatorRemoved(state, event.indicator);
		}
		case 'scroll-arrow-added':
		case 'scroll-arrow-removed':
		case 'label-added':
		case 'label-removed':
		case 'value-part-added':
		case 'value-part-removed':
		case 'item-text-added':
		case 'item-text-removed': {
			return brnSelectPartRegistered(state, event);
		}
		case 'item-equality-input': {
			return brnSelectItemEqualityChanged(state, context);
		}
		case 'value-changed': {
			return valueChanged(state, event, context);
		}
		case 'mode-changed': {
			if (event.value.kind === state.value.kind) return valueApplied(state, event.value, context);
			const initial = brnSelectInitialRewritten(state.initial, event.value);
			return brnSelectStepped(brnSelectTypeaheadWithoutSelection({ ...state, value: event.value, initial }, context));
		}
		case 'popup-opened': {
			return brnSelectOpened(state, context);
		}
		case 'opening-settled': {
			return brnSelectOpeningSettled(state, event.opening);
		}
		case 'items-settled': {
			return brnSelectItemsSettled(state, context);
		}
		case 'created': {
			return brnSelectCreated(state);
		}
		case 'initialised': {
			return brnSelectInitialised(state);
		}
		case 'form-written': {
			return brnSelectFormWritten(state, event.value);
		}
		case 'popup-closed': {
			return brnSelectClosed(state, context);
		}
		case 'popup-hidden': {
			return brnSelectHidden(state, context);
		}
		case 'selection-guard-elapsed': {
			return whenOpen(state, (open) =>
				brnSelectStepped({ ...open, gesture: { ...open.gesture, guard: BRN_SELECT_UNGUARDED } }),
			);
		}
		case 'trigger-focused': {
			return brnSelectTriggerFocused(state, context);
		}
		case 'trigger-pressed':
		case 'next-press-began':
		case 'trigger-clicked': {
			return brnSelectTriggerPressed(state, event);
		}
		case 'window-resized': {
			if (!brnSelectClosesOnWindowResize(state)) return brnSelectIgnored(state);
			return brnSelectStepped(state, [], false, 'close');
		}
		case 'focus-left': {
			return brnSelectFocusLeft(state);
		}
		case 'key-pressed': {
			return brnSelectKeyPressed(state, event, context);
		}
		case 'key-released': {
			return whenOpen(state, (open) => keyReleased(open, event.key));
		}
		case 'echo-ended': {
			return whenOpen(state, (open) =>
				brnSelectEchoedKey(open.activation) === null
					? brnSelectIgnored(open)
					: brnSelectStepped({ ...open, activation: brnSelectEchoEnded(open.activation) }),
			);
		}
		case 'item-hovered': {
			return whenOpen(state, (open) => brnSelectItemHovered(open, event, context));
		}
		case 'items-left': {
			return whenOpen(state, (open) => brnSelectItemsLeft(open, event, context));
		}
		case 'item-focused': {
			return whenOpen(state, (open) => brnSelectItemFocused(open, event.key));
		}
		case 'item-entered': {
			return whenOpen(state, (open) =>
				brnSelectStepped({ ...open, gesture: { ...open.gesture, pointerType: event.pointerType } }),
			);
		}
		case 'item-pointer-down': {
			return whenOpen(state, (open) => brnSelectItemPointerDown(open, event, context));
		}
		case 'item-dragged': {
			return whenOpen(state, (open) => brnSelectItemDragged(open, event.dy, context));
		}
		case 'item-released': {
			return whenOpen(state, (open) => brnSelectItemReleased(open, event, context));
		}
		case 'item-clicked': {
			return whenOpen(state, (open) => brnSelectItemClicked(open, event, context));
		}
		case 'list-added':
		case 'list-renamed':
		case 'list-removed': {
			return brnSelectListPartChanged(state, event);
		}
		case 'popup-positioned':
		case 'alignment-measured':
		case 'alignment-sized':
		case 'alignment-unmeasurable':
		case 'list-measured':
		case 'aligned-scroll-measured':
		case 'aligned-list-settled': {
			return whenOpen(state, (open) => brnSelectAligning(open, event, context));
		}
		case 'arrow-hovered':
		case 'arrow-left': {
			return whenOpen(state, (open) => brnSelectPointed(open, event, context));
		}
		case 'scroll-tick-elapsed': {
			return whenOpen(state, (open) => brnSelectScrollTicked(open, event, context));
		}
		case 'autofilled': {
			return brnSelectAutofilled(state, event, context);
		}
		case 'popup-mounted': {
			return brnSelectPopupMounted(state, context);
		}
		case 'items-mounted-input': {
			return brnSelectItemsMountedInput(state, context);
		}
		case 'hidden-input-focused': {
			return brnSelectStepped(state, [{ type: 'focus-trigger' }], true);
		}
		case 'query-edited':
		case 'query-written':
		case 'clear-pressed':
		case 'input-focus-changed': {
			return brnSelectFilterStep(state, event, context);
		}
		case 'highlight-reported':
		case 'change-proposed':
		case 'query-proposed': {
			return brnSelectOutputReported(state, event.type, context);
		}
		case 'destroyed': {
			return brnSelectStepped({ kind: 'destroyed' }, brnSelectTimersStopped(state));
		}
	}
}

export function nextBrnSelectState<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
	event: BrnSelectEvent<Key, Value, List, Mark, Part, Cause>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.kind) {
		case 'destroyed': {
			return brnSelectIgnored(state);
		}
		case 'closed':
		case 'open':
		case 'closing': {
			return brnSelectOutputsLast(brnSelectSelectionNoticed(state, live(state, event, context), context));
		}
	}
}
