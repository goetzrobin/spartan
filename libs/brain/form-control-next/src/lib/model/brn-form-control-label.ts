import type { BrnLabelableRole } from '@spartan-ng/brain/field-next';
import type {
	BrnFormControlCommand,
	BrnFormControlGovernance,
	BrnFormControlLabel,
	BrnFormControlLabelRef,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlStep,
} from './brn-form-control-model';
import { brnSettingsDisabled } from './brn-form-control-views';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };

export function brnLabelResolved<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	resolved: BrnFormControlLabelRef | null,
): Step<Value, Cause, Change, Touch> {
	const found = resolved === null || resolved.owner === 'field' ? null : resolved;
	const mark: BrnFormControlCommand<Value, Cause, Change, Touch>[] =
		found === null
			? []
			: [
					...(found.exists ? [] : [{ type: 'assign-label-id' as const, id: found.id }]),
					{ type: 'mark-label', id: found.id, disabled: brnSettingsDisabled(state) },
				];
	const label: BrnFormControlLabel =
		found === null ? { kind: 'none' } : { kind: 'marked', id: found.id, generated: !found.exists };
	switch (state.label.kind) {
		case 'none': {
			if (found === null) return { state, commands: [], result: IGNORED };
			return { state: { ...state, label }, commands: mark, result: ACCEPTED };
		}
		case 'marked': {
			if (found !== null && found.id === state.label.id) return { state, commands: [], result: IGNORED };
			const unmark = { type: 'unmark-label' as const, id: state.label.id, generated: state.label.generated };
			return { state: { ...state, label }, commands: [unmark, ...mark], result: ACCEPTED };
		}
	}
}

export function brnFormControlLabelRole<Value>(
	labelTarget: boolean,
	governance: BrnFormControlGovernance<Value>,
): BrnLabelableRole {
	if (!labelTarget) return 'group';
	switch (governance.kind) {
		case 'own': {
			return 'own';
		}
		case 'governed': {
			return 'governed';
		}
	}
}
