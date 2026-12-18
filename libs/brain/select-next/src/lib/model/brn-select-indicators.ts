import { brnSelectItemSelected } from './brn-select-derived';
import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectIndicatorNotice,
	type BrnSelectIndicatorRef,
	type BrnSelectLive,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';

type Live<Key, Value> = BrnSelectLive<Key, Value>;

function notified<Key, Value, Cause>(
	notices: readonly BrnSelectIndicatorNotice<Key>[],
): readonly BrnSelectCommand<Key, Value, Cause>[] {
	return notices.length === 0 ? [] : [{ type: 'notify-selection', notices }];
}

export function brnSelectIndicatorAdded<Key, Value, Cause>(
	state: Live<Key, Value>,
	key: Key,
	indicator: BrnSelectIndicatorRef,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	if (state.indicators.some((slot) => slot.indicator === indicator)) return brnSelectIgnored(state);
	const shown = brnSelectItemSelected(state, key, context);
	return brnSelectStepped(
		{ ...state, indicators: [...state.indicators, { key, indicator }] },
		notified([{ key, indicator, shown }]),
	);
}

export function brnSelectIndicatorRemoved<Key, Value, Cause>(
	state: Live<Key, Value>,
	indicator: BrnSelectIndicatorRef,
): BrnSelectStep<Key, Value, Cause> {
	if (!state.indicators.some((slot) => slot.indicator === indicator)) return brnSelectIgnored(state);
	return brnSelectStepped({ ...state, indicators: state.indicators.filter((slot) => slot.indicator !== indicator) });
}

export function brnSelectItemEqualityChanged<Key, Value, Cause>(
	state: Live<Key, Value>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	const notices = state.indicators.map((slot) => ({
		...slot,
		shown: brnSelectItemSelected(state, slot.key, context),
	}));
	return brnSelectStepped(state, notified(notices));
}

export function brnSelectSelectionNoticed<Key, Value, Cause>(
	before: Live<Key, Value>,
	step: BrnSelectStep<Key, Value, Cause>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	const after = step.state;
	if (after.kind === 'destroyed') return step;
	if (after.value === before.value && after.entries === before.entries && after.indicators === before.indicators) {
		return step;
	}
	const notices = after.indicators.flatMap((slot) => {
		const shown = brnSelectItemSelected(after, slot.key, context);
		return shown === brnSelectItemSelected(before, slot.key, context) ? [] : [{ ...slot, shown }];
	});
	if (notices.length === 0) return step;
	return { ...step, commands: [...step.commands, ...notified<Key, Value, Cause>(notices)] };
}
