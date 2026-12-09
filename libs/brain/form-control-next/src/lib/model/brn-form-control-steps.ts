import {
	brnChangeAnnounced,
	brnChangeCanceled,
	brnChangeGoverned,
	brnChangeProposed,
	brnPendingRefused,
	brnProposalRefused,
} from './brn-form-control-changes';
import { brnLabelResolved } from './brn-form-control-label';
import type {
	BrnFormControlCommand,
	BrnFormControlConfiguring,
	BrnFormControlContext,
	BrnFormControlEvent,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlSettings,
	BrnFormControlState,
	BrnFormControlStep,
} from './brn-form-control-model';
import {
	brnOwnerTouchListener,
	brnOwnerWithForm,
	brnOwnerWithInput,
	brnOwnerWithoutInput,
	brnOwnerWithTouch,
} from './brn-form-control-owner';
import { brnSettingsDisabled } from './brn-form-control-views';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;
type Event<Value, Cause, Change, Touch> = BrnFormControlEvent<Value, Cause, Change, Touch>;
type Settings<Value, Change, Touch> = BrnFormControlSettings<Value, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };

function stay<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> {
	return { state, commands: [], result: IGNORED };
}

function moved<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	commands: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] = [],
): Step<Value, Cause, Change, Touch> {
	return { state, commands, result: ACCEPTED };
}

function settingsAfter<Value, Cause, Change, Touch>(
	settings: Settings<Value, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Partial<Settings<Value, Change, Touch>> | null {
	switch (event.type) {
		case 'value-input-changed': {
			if (event.value === undefined) {
				const owner = brnOwnerWithoutInput(settings.owner);
				return owner === settings.owner ? null : { owner };
			}
			const owner = brnOwnerWithInput(settings.owner);
			if (owner === settings.owner && context.equal(settings.value, event.value)) return null;
			return { owner, value: event.value };
		}
		case 'form-value-written':
		case 'program-value-set': {
			return { value: event.value };
		}
		case 'disabled-input-changed': {
			return settings.disabledByInput === event.disabled ? null : { disabledByInput: event.disabled };
		}
		case 'form-disabled-changed': {
			return settings.disabledByForm === event.disabled ? null : { disabledByForm: event.disabled };
		}
		case 'readonly-input-changed': {
			return settings.readonly === event.readonly ? null : { readonly: event.readonly };
		}
		case 'form-change-registered': {
			return { owner: brnOwnerWithForm(settings.owner, event.listener) };
		}
		case 'form-touch-registered': {
			const owner = brnOwnerWithTouch(settings.owner, event.listener);
			return owner === settings.owner ? null : { owner };
		}
		case 'default-value-input-changed':
		case 'id-input-changed':
		case 'initialised':
		case 'rendered':
		case 'label-resolved':
		case 'change-proposed':
		case 'change-canceled':
		case 'change-announced':
		case 'change-governed':
		case 'focused':
		case 'blurred':
		case 'focus-lost':
		case 'destroyed': {
			return null;
		}
	}
}

function configuring<Value, Cause, Change, Touch>(
	state: BrnFormControlConfiguring<Value, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (event.type) {
		case 'default-value-input-changed': {
			return state.owner.kind === 'self'
				? moved({ ...state, value: event.value, initialValue: event.value })
				: stay(state);
		}
		case 'initialised': {
			return moved({
				...state,
				kind: 'ready',
				touched: false,
				focus: { kind: 'blurred' },
				pending: { kind: 'none' },
				proposals: 0,
				label: { kind: 'none' },
			});
		}
		case 'destroyed': {
			return moved({ kind: 'destroyed' });
		}
		case 'value-input-changed':
		case 'form-value-written':
		case 'program-value-set':
		case 'disabled-input-changed':
		case 'form-disabled-changed':
		case 'readonly-input-changed':
		case 'form-change-registered':
		case 'form-touch-registered':
		case 'id-input-changed':
		case 'rendered':
		case 'label-resolved':
		case 'change-proposed':
		case 'change-canceled':
		case 'change-announced':
		case 'change-governed':
		case 'focused':
		case 'blurred':
		case 'focus-lost': {
			const change = settingsAfter(state, event, context);
			if (change === null) return stay(state);
			const next = { ...state, ...change };
			return moved({ ...next, initialValue: next.value });
		}
	}
}

function settingsChanged<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	const change = settingsAfter(state, event, context);
	if (change === null) return stay(state);
	const next: Ready<Value, Cause, Change, Touch> = { ...state, ...change };
	const now = brnSettingsDisabled(next);
	if (brnSettingsDisabled(state) === now) return moved(next);
	const settled: Ready<Value, Cause, Change, Touch> = now ? { ...next, focus: { kind: 'blurred' } } : next;
	switch (settled.label.kind) {
		case 'none': {
			return moved(settled);
		}
		case 'marked': {
			return moved(settled, [{ type: 'mark-label', id: settled.label.id, disabled: now }]);
		}
	}
}

function blurred<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> {
	switch (state.focus.kind) {
		case 'blurred': {
			return stay(state);
		}
		case 'focused': {
			const listener = brnOwnerTouchListener(state.owner);
			return moved({ ...state, focus: { kind: 'blurred' }, touched: true }, [
				...(listener === null ? [] : [{ type: 'report-touched' as const, listener }]),
				{ type: 'emit-touched' },
			]);
		}
	}
}

function destroyed<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> {
	const refused = brnPendingRefused(state);
	switch (state.label.kind) {
		case 'none': {
			return moved({ kind: 'destroyed' }, refused);
		}
		case 'marked': {
			return moved({ kind: 'destroyed' }, [
				...refused,
				{ type: 'unmark-label', id: state.label.id, generated: state.label.generated },
			]);
		}
	}
}

function unready<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> | null {
	return event.type === 'change-proposed'
		? { state, commands: brnProposalRefused(event.settle), result: IGNORED }
		: null;
}

function ready<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (event.type) {
		case 'value-input-changed':
		case 'form-value-written':
		case 'program-value-set':
		case 'disabled-input-changed':
		case 'form-disabled-changed':
		case 'readonly-input-changed':
		case 'form-change-registered':
		case 'form-touch-registered': {
			return settingsChanged(state, event, context);
		}
		case 'default-value-input-changed':
		case 'initialised': {
			return stay(state);
		}
		case 'id-input-changed': {
			return moved(state, [{ type: 'await-render' }]);
		}
		case 'rendered': {
			return moved(state, [{ type: 'resolve-label' }]);
		}
		case 'label-resolved': {
			return brnLabelResolved(state, event.label);
		}
		case 'change-proposed': {
			return brnChangeProposed(state, { value: event.value, cause: event.cause, settle: event.settle }, context);
		}
		case 'change-canceled': {
			return brnChangeCanceled(state, event.id, context);
		}
		case 'change-announced': {
			return brnChangeAnnounced(state, event.id, context);
		}
		case 'change-governed': {
			return brnChangeGoverned(state, event.id, event.taken, context);
		}
		case 'focused': {
			return brnSettingsDisabled(state)
				? stay(state)
				: moved({ ...state, focus: { kind: 'focused', visible: event.visible } });
		}
		case 'blurred': {
			return blurred(state);
		}
		case 'focus-lost': {
			return state.focus.kind === 'focused' ? moved({ ...state, focus: { kind: 'blurred' } }) : stay(state);
		}
		case 'destroyed': {
			return destroyed(state);
		}
	}
}

export function nextBrnFormControlState<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (state.kind) {
		case 'destroyed': {
			return unready(state, event) ?? stay(state);
		}
		case 'configuring': {
			return unready(state, event) ?? configuring(state, event, context);
		}
		case 'ready': {
			return ready(state, event, context);
		}
	}
}
