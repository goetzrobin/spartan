import type { BrnLabelableRole } from '@spartan-ng/brain/field-next';
import type {
	BrnFormControlCommand,
	BrnFormControlContext,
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

interface Found {
	readonly id: string;
	readonly exists: boolean;
}

function brnLabelFound(resolved: BrnFormControlLabelRef | null, fieldLabelId: string | null): Found | null {
	if (resolved === null) return null;
	if (resolved.elementId.length === 0) return { id: resolved.fallbackId, exists: false };
	return resolved.elementId === fieldLabelId ? null : { id: resolved.elementId, exists: true };
}

export function brnLabelResolved<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	resolved: BrnFormControlLabelRef | null,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	const found = brnLabelFound(resolved, context.fieldLabelId);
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
