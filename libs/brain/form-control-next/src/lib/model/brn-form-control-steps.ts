import {
	brnChangeAnnounced,
	brnChangeCanceled,
	brnChangeGoverned,
	brnChangeProposed,
	brnPendingRefused,
	brnProposalRefused,
} from './brn-form-control-changes';
import { brnFieldRendered } from './brn-form-control-field';
import { brnLabelResolved } from './brn-form-control-label';
import type {
	BrnFormControlCommand,
	BrnFormControlConfiguring,
	BrnFormControlContext,
	BrnFormControlEvent,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlState,
	BrnFormControlStep,
} from './brn-form-control-model';
import { brnPopupClosed, brnPopupOpened, brnTouchedCommands } from './brn-form-control-popup';
import { brnChangesRelayed } from './brn-form-control-relay';
import { brnSettingsAfter } from './brn-form-control-settings';
import { type BrnFormControlSourcedStep, brnValueKept, brnValueWritten } from './brn-form-control-source';
import { brnSettingsDisabled } from './brn-form-control-views';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;
type Sourced<Value, Cause, Change, Touch> = BrnFormControlSourcedStep<Value, Cause, Change, Touch>;
type Event<Value, Cause, Change, Touch> = BrnFormControlEvent<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };
const FIELD_BLURRED = [{ type: 'report-field-blurred' }] as const;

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

function configuring<Value, Cause, Change, Touch>(
	state: BrnFormControlConfiguring<Value, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Sourced<Value, Cause, Change, Touch> {
	switch (event.type) {
		case 'default-value-input-changed': {
			return state.owner.kind === 'self'
				? brnValueWritten(moved({ ...state, value: event.value, initialValue: event.value }))
				: brnValueKept(stay(state));
		}
		case 'field-render-passed': {
			return brnValueKept(brnFieldRendered(state, context));
		}
		case 'initialised': {
			return brnValueKept(
				moved({
					...state,
					kind: 'ready',
					touched: false,
					focus: { kind: 'blurred' },
					popup: 'closed',
					pending: { kind: 'none' },
					proposals: 0,
					label: { kind: 'none' },
				}),
			);
		}
		case 'destroyed': {
			return brnValueKept(moved({ kind: 'destroyed' }));
		}
		case 'blurred': {
			return brnValueKept({ ...stay(state), commands: FIELD_BLURRED });
		}
		case 'value-input-changed':
		case 'form-value-written':
		case 'program-value-set':
		case 'disabled-input-changed':
		case 'form-disabled-changed':
		case 'governor-disabled-changed':
		case 'field-disabled-changed':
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
		case 'focus-lost':
		case 'popup-opened':
		case 'popup-closed': {
			const after = brnSettingsAfter(state, event, context);
			switch (after.kind) {
				case 'unchanged': {
					return brnValueKept(stay(state));
				}
				case 'settings': {
					return brnValueKept(moved({ ...state, ...after.change, initialValue: state.value }));
				}
				case 'value-written': {
					return brnValueWritten(moved({ ...state, ...after.change, initialValue: after.change.value }));
				}
			}
		}
	}
}

function settingsMoved<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	next: Ready<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> {
	const now = brnSettingsDisabled(next);
	if (brnSettingsDisabled(state) === now) return moved(next);
	const settled: Ready<Value, Cause, Change, Touch> = now ? { ...next, focus: { kind: 'blurred' } } : next;
	const unfocused: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] =
		now && state.focus.kind === 'focused' ? [{ type: 'report-field-unfocused' }] : [];
	switch (settled.label.kind) {
		case 'none': {
			return moved(settled, unfocused);
		}
		case 'marked': {
			return moved(settled, [...unfocused, { type: 'mark-label', id: settled.label.id, disabled: now }]);
		}
	}
}

function settingsChanged<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Sourced<Value, Cause, Change, Touch> {
	const after = brnSettingsAfter(state, event, context);
	switch (after.kind) {
		case 'unchanged': {
			return brnValueKept(stay(state));
		}
		case 'settings': {
			return brnValueKept(settingsMoved(state, { ...state, ...after.change }));
		}
		case 'value-written': {
			return brnValueWritten(settingsMoved(state, { ...state, ...after.change }));
		}
	}
}

function blurred<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> {
	if (state.popup === 'open') return stay(state);
	switch (state.focus.kind) {
		case 'blurred': {
			return { ...stay(state), commands: FIELD_BLURRED };
		}
		case 'focused': {
			return moved({ ...state, focus: { kind: 'blurred' }, touched: true }, brnTouchedCommands(state));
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
): Sourced<Value, Cause, Change, Touch> {
	switch (event.type) {
		case 'value-input-changed':
		case 'form-value-written':
		case 'program-value-set':
		case 'disabled-input-changed':
		case 'form-disabled-changed':
		case 'governor-disabled-changed':
		case 'field-disabled-changed':
		case 'readonly-input-changed':
		case 'form-change-registered':
		case 'form-touch-registered': {
			return settingsChanged(state, event, context);
		}
		case 'default-value-input-changed':
		case 'initialised': {
			return brnValueKept(stay(state));
		}
		case 'id-input-changed': {
			return brnValueKept(moved(state, [{ type: 'await-render' }]));
		}
		case 'rendered': {
			return brnValueKept(moved(state, [{ type: 'resolve-label' }]));
		}
		case 'label-resolved': {
			return brnValueKept(brnLabelResolved(state, event.label, event.fieldLabelId));
		}
		case 'change-proposed': {
			const { value, reason, cause, settle } = event;
			return brnValueKept(brnChangeProposed(state, { value, reason, cause, settle }, context));
		}
		case 'change-canceled': {
			return brnValueKept(brnChangeCanceled(state, event.id, context));
		}
		case 'change-announced': {
			return brnChangeAnnounced(state, event.id, context);
		}
		case 'change-governed': {
			return brnChangeGoverned(state, event.id, event.taken, context);
		}
		case 'focused': {
			return brnValueKept(
				brnSettingsDisabled(state)
					? stay(state)
					: moved({ ...state, focus: { kind: 'focused', visible: event.visible } }),
			);
		}
		case 'blurred': {
			return brnValueKept(blurred(state));
		}
		case 'focus-lost': {
			if (state.focus.kind !== 'focused') return brnValueKept(stay(state));
			return brnValueKept(moved({ ...state, focus: { kind: 'blurred' } }, [{ type: 'report-field-unfocused' }]));
		}
		case 'popup-opened': {
			return brnValueKept(brnPopupOpened(state));
		}
		case 'popup-closed': {
			return brnValueKept(brnPopupClosed(state, event.reason));
		}
		case 'field-render-passed': {
			return brnValueKept(brnFieldRendered(state, context));
		}
		case 'destroyed': {
			return brnValueKept(destroyed(state));
		}
	}
}

function stepped<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Sourced<Value, Cause, Change, Touch> {
	switch (state.kind) {
		case 'destroyed': {
			return brnValueKept(unready(state, event) ?? stay(state));
		}
		case 'configuring': {
			const refused = unready(state, event);
			return refused === null ? configuring(state, event, context) : brnValueKept(refused);
		}
		case 'ready': {
			return ready(state, event, context);
		}
	}
}

export function nextBrnFormControlState<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	return brnChangesRelayed(state, stepped(state, event, context), event, context);
}
