import type {
	BrnFormControlCommand,
	BrnFormControlContext,
	BrnFormControlEquality,
	BrnFormControlEvent,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlStep,
} from './brn-form-control-model';
import { BRN_NOTHING_HELD } from './brn-form-control-reporting';
import { type BrnFormControlValueWritten, brnSettingsAfter } from './brn-form-control-settings';
import { type BrnFormControlSourcedStep, brnValueKept, brnValueWritten } from './brn-form-control-source';
import { brnSettingsDisabled } from './brn-form-control-views';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };
const EVERY_VALUE_DIFFERS: BrnFormControlEquality<unknown> = { equal: () => false };

function moved<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	commands: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] = [],
): BrnFormControlStep<Value, Cause, Change, Touch> {
	return { state, commands, result: ACCEPTED };
}

function settingsMoved<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	next: Ready<Value, Cause, Change, Touch>,
): BrnFormControlStep<Value, Cause, Change, Touch> {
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

function valueWritten<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	change: BrnFormControlValueWritten<Value, Change, Touch>,
): BrnFormControlSourcedStep<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none':
		case 'announcing':
		case 'governing': {
			return brnValueWritten(settingsMoved(state, { ...state, ...change }));
		}
		case 'resuming': {
			const pending = { ...state.pending, held: BRN_NOTHING_HELD };
			return brnValueWritten(settingsMoved(state, { ...state, ...change, pending }));
		}
		case 'reporting': {
			const { value, ...settings } = change;
			const pending = { ...state.pending, held: { kind: 'value' as const, value } };
			return brnValueKept(settingsMoved(state, { ...state, ...settings, pending }));
		}
	}
}

function holdsWrites<Value, Cause, Change, Touch>(state: Ready<Value, Cause, Change, Touch>): boolean {
	switch (state.pending.kind) {
		case 'none':
		case 'announcing':
		case 'governing': {
			return false;
		}
		case 'reporting': {
			return true;
		}
		case 'resuming': {
			return state.pending.held.kind === 'value';
		}
	}
}

export function brnSettingsChanged<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	event: BrnFormControlEvent<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): BrnFormControlSourcedStep<Value, Cause, Change, Touch> {
	const after = brnSettingsAfter<Value, Cause, Change, Touch>(
		state,
		event,
		holdsWrites(state) ? EVERY_VALUE_DIFFERS : context,
	);
	switch (after.kind) {
		case 'unchanged': {
			return brnValueKept({ state, commands: [], result: IGNORED });
		}
		case 'settings': {
			return brnValueKept(settingsMoved(state, { ...state, ...after.change }));
		}
		case 'value-written': {
			return valueWritten(state, after.change);
		}
	}
}
