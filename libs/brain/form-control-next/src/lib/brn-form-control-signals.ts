import { computed, type Signal, untracked } from '@angular/core';
import type { BrnFieldBinding } from '@spartan-ng/brain/field-next';
import type { BrnFormControlOptions, BrnFormControlProgramState } from './brn-form-control-token';
import type { BrnFormControlContext, BrnFormControlGovernance } from './model/brn-form-control-model';
import {
	BRN_START_EMPTY,
	brnEmptyAsStart,
	type BrnFormControlStart,
	brnSameWithStart,
} from './model/brn-form-control-start';
import {
	brnFormControlDirtyWith,
	brnFormControlDisabled,
	brnFormControlFocused,
	brnFormControlFocusVisible,
	brnFormControlLabelId,
	brnFormControlReadonly,
	brnFormControlTouched,
	brnFormControlValue,
	brnFormControlValueGiven,
	brnGovernedDirty,
	brnGovernedValue,
} from './model/brn-form-control-views';

export interface BrnFormControlSignals<Value> {
	readonly value: Signal<Value>;
	readonly disabled: Signal<boolean>;
	readonly readonly: Signal<boolean>;
	readonly touched: Signal<boolean>;
	readonly dirty: Signal<boolean>;
	readonly focused: Signal<boolean>;
	readonly focusVisible: Signal<boolean>;
	readonly valueGiven: Signal<boolean>;
	readonly labelId: Signal<string | null>;
	readonly fieldName: Signal<string | null>;
}

function startOf<Value>(options: BrnFormControlOptions<Value>): BrnFormControlStart<Value> {
	return options.start?.() ?? BRN_START_EMPTY;
}

export function brnFormControlFieldValue<Value>(options: BrnFormControlOptions<Value>, value: Value): Value {
	return brnEmptyAsStart(
		value,
		untracked(() => startOf(options)),
	);
}

export function brnFormControlFilled<Value>(options: BrnFormControlOptions<Value>, value: Value): boolean {
	if (options.filled !== undefined) return options.filled(value);
	const { equal } = brnSameWithStart(
		options,
		untracked(() => startOf(options)),
	);
	return !equal(value, options.empty);
}

export function brnFormControlSignals<Value>(
	state: Signal<BrnFormControlProgramState<Value>>,
	options: BrnFormControlOptions<Value>,
	governance: Signal<BrnFormControlGovernance<Value>>,
	binding: BrnFieldBinding,
): BrnFormControlSignals<Value> {
	return {
		value: computed(() => brnGovernedValue(brnFormControlValue(state(), options.empty), governance())),
		disabled: computed(() => brnFormControlDisabled(state())),
		readonly: computed(() => brnFormControlReadonly(state())),
		touched: computed(() => brnFormControlTouched(state(), binding.forms()?.touched ?? null)),
		dirty: computed(() =>
			brnGovernedDirty(
				brnFormControlDirtyWith(state(), brnSameWithStart(options, startOf(options)), binding.forms()?.dirty ?? null),
				governance(),
			),
		),
		focused: computed(() => brnFormControlFocused(state())),
		focusVisible: computed(() => brnFormControlFocusVisible(state())),
		valueGiven: computed(() => brnFormControlValueGiven(state(), options.empty, startOf(options))),
		labelId: computed(() => brnFormControlLabelId(state()) ?? binding.labelId()),
		fieldName: binding.controlName,
	};
}

export function brnFormControlContext<Value>(
	options: BrnFormControlOptions<Value>,
	governance: () => BrnFormControlGovernance<Value>,
): BrnFormControlContext<Value> {
	const { equalProposal } = options;
	return {
		touchesOnChange: options.touchesOnChange ?? false,
		equalProposal: typeof equalProposal === 'function' ? equalProposal() : equalProposal,
		equal: options.equal,
		start: startOf(options),
		get governance() {
			return untracked(governance);
		},
	};
}
