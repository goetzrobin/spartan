import type { BrnFormControlContext, BrnFormControlState } from './brn-form-control-model';

type State<Value> = BrnFormControlState<Value, unknown, unknown>;

export function brnFormControlDisabled<Value>(state: State<Value>): boolean {
	return state.disabledByInput || state.disabledByForm;
}

export function brnFormControlDirty<Value>(state: State<Value>, context: BrnFormControlContext<Value>): boolean {
	return !context.equal(state.value, state.initialValue);
}

export function brnFormControlTouched<Value>(state: State<Value>, formTouched: boolean | null): boolean {
	return formTouched ?? state.touched;
}

export function brnFormControlDirtyWith<Value>(
	state: State<Value>,
	context: BrnFormControlContext<Value>,
	formDirty: boolean | null,
): boolean {
	return formDirty ?? brnFormControlDirty(state, context);
}

export function brnFormControlFocused<Value>(state: State<Value>): boolean {
	switch (state.focus.kind) {
		case 'blurred': {
			return false;
		}
		case 'focused': {
			return true;
		}
	}
}

export function brnFormControlFocusVisible<Value>(state: State<Value>): boolean {
	switch (state.focus.kind) {
		case 'blurred': {
			return false;
		}
		case 'focused': {
			return state.focus.visible;
		}
	}
}

export function brnFormControlBound<Value>(state: State<Value>): boolean {
	return state.changeListener !== null;
}

function idsOf(list: string | null): readonly string[] {
	return list === null ? [] : list.split(/\s+/).filter((id) => id.length > 0);
}

export function brnMergeDescribedBy(own: string | null, field: string | null): string | null {
	const ids = [...new Set([...idsOf(own), ...idsOf(field)])];
	return ids.length === 0 ? null : ids.join(' ');
}

export function brnLabelledBy(
	ariaLabel: string | null,
	ariaLabelledby: string | null,
	labelId: string | null,
): string | null {
	if (ariaLabelledby !== null && ariaLabelledby.length > 0) return ariaLabelledby;
	if (ariaLabel !== null && ariaLabel.length > 0) return null;
	return labelId;
}
