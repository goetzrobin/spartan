import {
	brnFieldChanged,
	brnFieldCommitted,
	brnFieldIdleOf,
	brnFieldInterrupted,
	brnFieldTimerCanceled,
	brnFieldValidatorDeferred,
	brnFieldValidatorReturned,
	brnFieldValidityRead,
} from './brn-field-commit';
import { brnFieldControlStep } from './brn-field-control-steps';
import { brnFieldCustomInspected, brnFieldCustomRestored } from './brn-field-custom';
import { brnFieldDisplayOf, brnFieldSameDisplay } from './brn-field-display';
import { brnFieldFormsStep } from './brn-field-forms';
import type {
	BrnFieldCommand,
	BrnFieldContext,
	BrnFieldEvent,
	BrnFieldLive,
	BrnFieldResult,
	BrnFieldState,
	BrnFieldStep,
} from './brn-field-model';
import { brnFieldNameOf } from './brn-field-reads';
import { brnFieldEarlierObserved, brnFieldEarlierOf, brnFieldSourceRole } from './brn-field-registrations';
import { brnFieldRevealedBy } from './brn-field-reveal';
import { brnFieldSettingsAfter } from './brn-field-settings';
import { brnFieldIsInitial, brnFieldValuesEqual } from './brn-field-validity';

type Live<Handle> = BrnFieldLive<Handle>;
type Step<Handle> = BrnFieldStep<Handle>;
type Event<Handle> = BrnFieldEvent<Handle>;
type Command<Handle> = BrnFieldCommand<Handle>;

const ACCEPTED: BrnFieldResult = { decision: 'accepted' };
const IGNORED: BrnFieldResult = { decision: 'ignored' };

function stay<Handle>(state: BrnFieldState<Handle>): Step<Handle> {
	return { state, commands: [], result: IGNORED };
}

function moved<Handle>(state: BrnFieldState<Handle>, commands: readonly Command<Handle>[] = []): Step<Handle> {
	return { state, commands, result: ACCEPTED };
}

function after<Handle>(before: readonly Command<Handle>[], step: Step<Handle>): Step<Handle> {
	return { state: step.state, commands: [...before, ...step.commands], result: ACCEPTED };
}

function errorCleared<Handle>(state: Live<Handle>): readonly Command<Handle>[] {
	const name = brnFieldNameOf(state);
	return name === null ? [] : [{ type: 'clear-form-error', name }];
}

function earlierSeen<Handle>(
	state: Live<Handle>,
	source: string,
	value: unknown,
	filled: boolean | null,
): Step<Handle> {
	const stacked = brnFieldEarlierOf(state, source);
	if (stacked === null) return stay(state);
	const next = filled ?? stacked.filled;
	if (brnFieldValuesEqual(stacked.seen, value) && stacked.filled === next) return stay(state);
	return moved(brnFieldEarlierObserved(state, source, value, next));
}

function valueChanged<Handle>(
	state: Live<Handle>,
	event: Extract<Event<Handle>, { readonly type: 'control-value-changed' }>,
	context: BrnFieldContext,
): Step<Handle> {
	switch (state.source.kind) {
		case 'forms': {
			if (state.filled === event.filled && brnFieldValuesEqual(state.seen, event.value)) return stay(state);
			return moved({ ...state, seen: event.value, filled: event.filled });
		}
		case 'native': {
			if (state.filled === event.filled && brnFieldValuesEqual(state.seen, event.value)) return stay(state);
			const initial = state.initialValue;
			const moves = initial.kind === 'captured' && !brnFieldValuesEqual(event.value, initial.value);
			const dirty = initial.kind === 'captured' && !brnFieldIsInitial(event.value, initial.value);
			const next = {
				...state,
				seen: event.value,
				filled: event.filled,
				dirty,
				required: moves ? 'enforced' : state.required,
			};
			if (next.kind === 'committing') return moved(next, errorCleared(state));
			return after(errorCleared(state), brnFieldChanged(next, event.value, context));
		}
	}
}

function waited<Handle>(state: Live<Handle>, context: BrnFieldContext): Step<Handle> {
	switch (state.kind) {
		case 'idle':
		case 'validating': {
			return stay(state);
		}
		case 'debouncing': {
			return brnFieldCommitted(brnFieldIdleOf(state), state.awaited, false, context);
		}
		case 'committing': {
			return stay(state);
		}
	}
}

function submitWaited<Handle>(state: Live<Handle>, value: unknown, context: BrnFieldContext): Step<Handle> {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'validating': {
			return stay(state);
		}
		case 'committing': {
			return brnFieldCommitted(brnFieldIdleOf(state), value, false, context);
		}
	}
}

function live<Handle>(state: Live<Handle>, event: Event<Handle>, context: BrnFieldContext): Step<Handle> {
	switch (event.type) {
		case 'name-input-changed':
		case 'disabled-input-changed':
		case 'invalid-input-changed':
		case 'touched-input-changed':
		case 'dirty-input-changed':
		case 'validation-mode-input-changed':
		case 'show-errors-input-changed':
		case 'debounce-input-changed':
		case 'fieldset-disabled-changed':
		case 'form-errors-changed':
		case 'form-trigger-changed': {
			const next = brnFieldSettingsAfter(state, event);
			return next === null ? stay(state) : moved(next);
		}
		case 'control-registered':
		case 'control-unregistered':
		case 'control-renamed':
		case 'control-disabled-changed':
		case 'control-invalid-changed':
		case 'control-focused':
		case 'control-focus-released':
		case 'control-blurred':
		case 'render-passed': {
			return brnFieldControlStep(state, event, context);
		}
		case 'control-value-observed': {
			if (brnFieldSourceRole(state, event.source) !== 'current')
				return earlierSeen(state, event.source, event.value, event.filled);
			if (brnFieldValuesEqual(state.seen, event.value)) return stay(state);
			return valueChanged(state, { ...event, type: 'control-value-changed' }, context);
		}
		case 'control-value-dismissed': {
			if (brnFieldSourceRole(state, event.source) !== 'current')
				return earlierSeen(state, event.source, event.value, null);
			return brnFieldValuesEqual(state.seen, event.value) ? stay(state) : moved({ ...state, seen: event.value });
		}
		case 'control-value-changed': {
			if (brnFieldSourceRole(state, event.source) !== 'current')
				return earlierSeen(state, event.source, event.value, event.filled);
			return valueChanged(state, event, context);
		}
		case 'control-committed': {
			if (brnFieldSourceRole(state, event.source) !== 'current') return stay(state);
			if (state.source.kind === 'forms') return stay(state);
			if (!event.deferred) return brnFieldCommitted({ ...state, touched: true }, event.value, false, context);
			return moved({ ...brnFieldInterrupted(state), kind: 'committing', touched: true }, [
				...brnFieldTimerCanceled(state),
				{ type: 'await-submit' },
			]);
		}
		case 'form-submitted': {
			if (state.source.kind === 'forms') return brnFieldFormsStep(state, event);
			return brnFieldCommitted(
				{ ...state, reveal: brnFieldRevealedBy(state.reveal, 'submit'), required: 'enforced' },
				event.value,
				false,
				context,
			);
		}
		case 'form-reset': {
			return moved(
				{
					...brnFieldInterrupted(state),
					touched: false,
					dirty: false,
					filled: event.filled,
					reveal: { kind: 'hidden' },
					required: 'suppressed',
					validity: { kind: 'unchecked' },
					value: event.value,
					seen: event.value,
					initialValue: { kind: 'captured', value: event.value },
					custom: { kind: 'none' },
				},
				[...brnFieldTimerCanceled(state), ...brnFieldCustomRestored(state)],
			);
		}
		case 'validation-requested':
		case 'validate-called': {
			if (state.source.kind === 'forms') return brnFieldFormsStep(state, event);
			return brnFieldCommitted({ ...state, required: 'enforced' }, event.value, false, context);
		}
		case 'forms-observed':
		case 'forms-released':
		case 'forms-reset':
		case 'form-submit-observed': {
			return brnFieldFormsStep(state, event);
		}
		case 'wait-elapsed': {
			return waited(state, context);
		}
		case 'submit-wait-ended': {
			return submitWaited(state, event.value, context);
		}
		case 'validity-read': {
			return brnFieldValidityRead(state, event, context);
		}
		case 'custom-validity-inspected': {
			return brnFieldCustomInspected(state, event);
		}
		case 'validator-deferred': {
			return brnFieldValidatorDeferred(state, event);
		}
		case 'validator-returned': {
			return brnFieldValidatorReturned(state, event);
		}
		case 'validator-failed': {
			if (state.kind !== 'validating' || event.id !== state.id) return stay(state);
			return moved(brnFieldIdleOf(state));
		}
		case 'destroyed': {
			return moved({ kind: 'destroyed' }, brnFieldTimerCanceled(state));
		}
	}
}

function stepped<Handle>(state: BrnFieldState<Handle>, event: Event<Handle>, context: BrnFieldContext): Step<Handle> {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return live(state, event, context);
		}
		case 'destroyed': {
			return stay(state);
		}
	}
}

export function nextBrnFieldState<Handle>(
	state: BrnFieldState<Handle>,
	event: Event<Handle>,
	context: BrnFieldContext,
): Step<Handle> {
	const step = stepped(state, event, context);
	const [before, after] = [brnFieldDisplayOf(state, context), brnFieldDisplayOf(step.state, context)];
	if (before === null || after === null) return step;
	const name = brnFieldNameOf(step.state);
	const reports: Command<Handle>[] = [
		...(name === brnFieldNameOf(state) ? [] : [{ type: 'report-name' as const, name }]),
		...(before.disabled === after.disabled ? [] : [{ type: 'report-disabled' as const, disabled: after.disabled }]),
		...(brnFieldSameDisplay(before, after) ? [] : [{ type: 'report-display' as const }]),
	];
	return reports.length === 0 ? step : { ...step, commands: [...step.commands, ...reports] };
}
