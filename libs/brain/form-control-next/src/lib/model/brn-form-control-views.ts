import type {
	BrnFormControlEquality,
	BrnFormControlGovernance,
	BrnFormControlSettings,
	BrnFormControlState,
} from './brn-form-control-model';
import { brnOwnerListener } from './brn-form-control-owner';

type State<Value> = BrnFormControlState<Value, unknown, unknown, unknown>;

export function brnSettingsDisabled<Value>(settings: BrnFormControlSettings<Value, unknown, unknown>): boolean {
	return settings.disabledByInput || settings.disabledByForm;
}

export function brnFormControlValue<Value>(state: State<Value>, empty: Value): Value {
	switch (state.kind) {
		case 'configuring':
		case 'ready': {
			return state.value;
		}
		case 'destroyed': {
			return empty;
		}
	}
}

export function brnGovernedValue<Value>(own: Value, governance: BrnFormControlGovernance<Value>): Value {
	switch (governance.kind) {
		case 'own': {
			return own;
		}
		case 'governed': {
			return governance.value;
		}
	}
}

export function brnGovernedDisabled<Value>(own: boolean, governance: BrnFormControlGovernance<Value>): boolean {
	switch (governance.kind) {
		case 'own': {
			return own;
		}
		case 'governed': {
			return own || governance.disabled;
		}
	}
}

export function brnGovernedDirty<Value>(own: boolean, governance: BrnFormControlGovernance<Value>): boolean {
	switch (governance.kind) {
		case 'own': {
			return own;
		}
		case 'governed': {
			return false;
		}
	}
}

export function brnGovernedFocus<Value>(own: boolean, governance: BrnFormControlGovernance<Value>): boolean {
	switch (governance.kind) {
		case 'own': {
			return own;
		}
		case 'governed': {
			return own && !governance.disabled;
		}
	}
}

export function brnFormControlPassed<Value>(state: State<Value>): number {
	switch (state.kind) {
		case 'configuring':
		case 'destroyed': {
			return 0;
		}
		case 'ready': {
			return state.passed;
		}
	}
}

export function brnFormControlValueGiven<Value>(state: State<Value>, empty: Value): boolean {
	switch (state.kind) {
		case 'destroyed': {
			return false;
		}
		case 'configuring':
		case 'ready': {
			switch (state.owner.kind) {
				case 'input':
				case 'input-and-form': {
					return true;
				}
				case 'self':
				case 'form': {
					return state.initialValue !== empty;
				}
			}
		}
	}
}

export function brnFormControlDisabled<Value>(state: State<Value>): boolean {
	switch (state.kind) {
		case 'configuring':
		case 'ready': {
			return brnSettingsDisabled(state);
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnFormControlReadonly<Value>(state: State<Value>): boolean {
	switch (state.kind) {
		case 'configuring':
		case 'ready': {
			return state.readonly;
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnFormControlDirty<Value>(state: State<Value>, context: BrnFormControlEquality<Value>): boolean {
	switch (state.kind) {
		case 'configuring':
		case 'ready': {
			return !context.equal(state.value, state.initialValue);
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnFormControlDirtyWith<Value>(
	state: State<Value>,
	context: BrnFormControlEquality<Value>,
	formDirty: boolean | null,
): boolean {
	return formDirty ?? brnFormControlDirty(state, context);
}

export function brnFormControlTouched<Value>(state: State<Value>, formTouched: boolean | null): boolean {
	switch (state.kind) {
		case 'configuring':
		case 'destroyed': {
			return formTouched ?? false;
		}
		case 'ready': {
			return formTouched ?? state.touched;
		}
	}
}

export function brnFormControlFocused<Value>(state: State<Value>): boolean {
	switch (state.kind) {
		case 'configuring':
		case 'destroyed': {
			return false;
		}
		case 'ready': {
			return state.focus.kind === 'focused';
		}
	}
}

export function brnFormControlFocusVisible<Value>(state: State<Value>): boolean {
	switch (state.kind) {
		case 'configuring':
		case 'destroyed': {
			return false;
		}
		case 'ready': {
			switch (state.focus.kind) {
				case 'blurred': {
					return false;
				}
				case 'focused': {
					return state.focus.visible;
				}
			}
		}
	}
}

export function brnFormControlLabelId<Value>(state: State<Value>): string | null {
	switch (state.kind) {
		case 'configuring':
		case 'destroyed': {
			return null;
		}
		case 'ready': {
			switch (state.label.kind) {
				case 'none': {
					return null;
				}
				case 'marked': {
					return state.label.id;
				}
			}
		}
	}
}

export function brnFormControlBound<Value>(state: State<Value>): boolean {
	switch (state.kind) {
		case 'configuring':
		case 'ready': {
			return brnOwnerListener(state.owner) !== null;
		}
		case 'destroyed': {
			return false;
		}
	}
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
