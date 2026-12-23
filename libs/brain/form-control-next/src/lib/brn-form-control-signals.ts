import { computed, type Signal, untracked } from '@angular/core';
import type { BrnFieldBinding } from '@spartan-ng/brain/field-next';
import type { BrnFormControlOptions, BrnFormControlProgramState } from './brn-form-control-token';
import type { BrnFormControlContext, BrnFormControlGovernance } from './model/brn-form-control-model';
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
			brnGovernedDirty(brnFormControlDirtyWith(state(), options, binding.forms()?.dirty ?? null), governance()),
		),
		focused: computed(() => brnFormControlFocused(state())),
		focusVisible: computed(() => brnFormControlFocusVisible(state())),
		valueGiven: computed(() => brnFormControlValueGiven(state(), options.empty)),
		labelId: computed(() => brnFormControlLabelId(state()) ?? binding.labelId()),
		fieldName: binding.controlName,
	};
}

export function brnFormControlContext<Value>(
	options: BrnFormControlOptions<Value>,
	governance: Signal<BrnFormControlGovernance<Value>>,
): BrnFormControlContext<Value> {
	const { equalProposal } = options;
	return {
		touchesOnChange: options.touchesOnChange ?? false,
		equalProposal: typeof equalProposal === 'function' ? equalProposal() : equalProposal,
		equal: options.equal,
		get governance() {
			return untracked(governance);
		},
	};
}
