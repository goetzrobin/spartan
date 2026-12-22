import type {
	BrnFormControlCommand,
	BrnFormControlContext,
	BrnFormControlEvent,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlStep,
} from './brn-form-control-model';
import { brnOwnerAnswered } from './brn-form-control-owner-answer';
import { brnSettingsAfter } from './brn-form-control-settings';
import { brnSettingsDisabled } from './brn-form-control-views';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Event<Value, Cause, Change, Touch> = BrnFormControlEvent<Value, Cause, Change, Touch>;
type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };

export function brnSettingsChanged<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	const change = brnSettingsAfter(state, event, context);
	if (change === null) return { state, commands: [], result: IGNORED };
	const next: Ready<Value, Cause, Change, Touch> = { ...state, ...change };
	const now = brnSettingsDisabled(next);
	if (brnSettingsDisabled(state) === now) return { state: next, commands: [], result: ACCEPTED };
	const settled: Ready<Value, Cause, Change, Touch> = now ? { ...next, focus: { kind: 'blurred' } } : next;
	const unfocused: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] =
		now && state.focus.kind === 'focused' ? [{ type: 'report-field-unfocused' }] : [];
	switch (settled.label.kind) {
		case 'none': {
			return { state: settled, commands: unfocused, result: ACCEPTED };
		}
		case 'marked': {
			return {
				state: settled,
				commands: [...unfocused, { type: 'mark-label', id: settled.label.id, disabled: now }],
				result: ACCEPTED,
			};
		}
	}
}

export function brnValueGiven<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	const answered = brnOwnerAnswered(state);
	const step = brnSettingsChanged(answered, event, context);
	return answered === state ? step : { ...step, result: ACCEPTED };
}
