import type {
	BrnFormControlCommand,
	BrnFormControlContext,
	BrnFormControlEvent,
	BrnFormControlResult,
	BrnFormControlState,
	BrnFormControlStep,
} from './brn-form-control-model';
import { brnFormControlDisabled, brnFormControlFocused } from './brn-form-control-views';

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };

function stay<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Change, Touch>,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	return { state, commands: [], result: IGNORED };
}

function moved<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Change, Touch>,
	commands: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] = [],
): BrnFormControlStep<Value, Cause, Change, Touch> {
	return { state, commands, result: ACCEPTED };
}

function adopted<Value, Change, Touch>(
	state: BrnFormControlState<Value, Change, Touch>,
	value: Value,
): BrnFormControlState<Value, Change, Touch> {
	switch (state.kind) {
		case 'configuring': {
			return { ...state, value, initialValue: value };
		}
		case 'ready':
		case 'destroyed': {
			return { ...state, value };
		}
	}
}

function valueInput<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Change, Touch>,
	value: Value | undefined,
	context: BrnFormControlContext<Value>,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	if (value === undefined) {
		return state.mode === 'uncontrolled' ? stay(state) : moved({ ...state, mode: 'uncontrolled' });
	}
	if (state.mode === 'controlled' && context.equal(state.value, value)) return stay(state);
	return moved({ ...adopted(state, value), mode: 'controlled' });
}

function defaultInput<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Change, Touch>,
	value: Value,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	const open = state.kind === 'configuring' && state.mode === 'uncontrolled' && state.changeListener === null;
	return open ? moved(adopted(state, value)) : stay(state);
}

function disabledChanged<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Change, Touch>,
	next: BrnFormControlState<Value, Change, Touch>,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	const was = brnFormControlDisabled(state);
	const now = brnFormControlDisabled(next);
	if (state.disabledByInput === next.disabledByInput && state.disabledByForm === next.disabledByForm) {
		return stay(state);
	}
	const settled = now && brnFormControlFocused(next) ? { ...next, focus: { kind: 'blurred' as const } } : next;
	return moved(settled, was === now || next.labelId === null ? [] : [{ type: 'mark-label', disabled: now }]);
}

function proposed<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Change, Touch>,
	value: Value,
	cause: Cause | null,
	context: BrnFormControlContext<Value>,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	if (state.kind !== 'ready' || brnFormControlDisabled(state) || state.readonly) return stay(state);
	if (context.equal(state.value, value)) return stay(state);
	const id = state.proposals + 1;
	return moved({ ...state, proposals: id, pending: { kind: 'proposed', id, value } }, [
		{ type: 'announce-change', id, value, cause },
	]);
}

function canceled<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Change, Touch>,
	id: number,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none': {
			return stay(state);
		}
		case 'proposed': {
			return state.pending.id === id ? moved({ ...state, pending: { kind: 'none' } }) : stay(state);
		}
	}
}

function announced<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Change, Touch>,
	id: number,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none': {
			return stay(state);
		}
		case 'proposed': {
			if (state.pending.id !== id) return stay(state);
			const value = state.pending.value;
			const settled: BrnFormControlState<Value, Change, Touch> = { ...state, pending: { kind: 'none' } };
			const owns = state.mode === 'uncontrolled' || state.changeListener !== null;
			return moved(owns ? { ...settled, value } : settled, [
				...(state.changeListener === null
					? []
					: [{ type: 'report-change' as const, listener: state.changeListener, value }]),
				{ type: 'emit-change', value },
			]);
		}
	}
}

function blurred<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Change, Touch>,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	if (brnFormControlDisabled(state)) return stay(state);
	return moved({ ...state, focus: { kind: 'blurred' }, touched: true }, [
		...(state.touchListener === null ? [] : [{ type: 'report-touched' as const, listener: state.touchListener }]),
		{ type: 'emit-touched' },
	]);
}

function labelResolved<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Change, Touch>,
	labelId: string | null,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	if (state.labelId === labelId) return stay(state);
	return moved(
		{ ...state, labelId },
		labelId === null ? [] : [{ type: 'mark-label', disabled: brnFormControlDisabled(state) }],
	);
}

function live<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Change, Touch>,
	event: BrnFormControlEvent<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	switch (event.type) {
		case 'value-input-changed': {
			return valueInput(state, event.value, context);
		}
		case 'default-value-input-changed': {
			return defaultInput(state, event.value);
		}
		case 'disabled-input-changed': {
			return disabledChanged(state, { ...state, disabledByInput: event.disabled });
		}
		case 'form-disabled-changed': {
			return disabledChanged(state, { ...state, disabledByForm: event.disabled });
		}
		case 'readonly-input-changed': {
			return state.readonly === event.readonly ? stay(state) : moved({ ...state, readonly: event.readonly });
		}
		case 'id-input-changed': {
			return state.kind === 'ready' ? moved(state, [{ type: 'resolve-label' }]) : stay(state);
		}
		case 'initialised': {
			return state.kind === 'configuring' ? moved({ ...state, kind: 'ready' }) : stay(state);
		}
		case 'rendered': {
			return moved(state, [{ type: 'resolve-label' }]);
		}
		case 'label-resolved': {
			return labelResolved(state, event.labelId);
		}
		case 'form-value-written':
		case 'program-value-set': {
			return moved(adopted(state, event.value));
		}
		case 'form-change-registered': {
			return moved({ ...state, changeListener: event.listener });
		}
		case 'form-touch-registered': {
			return moved({ ...state, touchListener: event.listener });
		}
		case 'change-proposed': {
			return proposed(state, event.value, event.cause, context);
		}
		case 'change-canceled': {
			return canceled(state, event.id);
		}
		case 'change-announced': {
			return announced(state, event.id);
		}
		case 'focused': {
			return brnFormControlDisabled(state)
				? stay(state)
				: moved({ ...state, focus: { kind: 'focused', visible: event.visible } });
		}
		case 'blurred': {
			return blurred(state);
		}
		case 'destroyed': {
			return moved({ ...state, kind: 'destroyed', focus: { kind: 'blurred' }, pending: { kind: 'none' } });
		}
	}
}

export function nextBrnFormControlState<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Change, Touch>,
	event: BrnFormControlEvent<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	switch (state.kind) {
		case 'destroyed': {
			return stay(state);
		}
		case 'configuring':
		case 'ready': {
			return live(state, event, context);
		}
	}
}
