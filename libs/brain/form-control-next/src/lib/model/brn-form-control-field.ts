import type {
	BrnFormControlCommand,
	BrnFormControlConfiguring,
	BrnFormControlContext,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlStep,
} from './brn-form-control-model';

type Command<Value, Cause, Change, Touch> = BrnFormControlCommand<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };

export function brnValueRelays<Value, Cause, Change, Touch>(
	value: Value,
	context: BrnFormControlContext<Value>,
): readonly Command<Value, Cause, Change, Touch>[] {
	switch (context.governance.kind) {
		case 'own': {
			return [{ type: 'relay-value', value }, { type: 'await-field-render' }];
		}
		case 'governed': {
			return [{ type: 'relay-value', value }];
		}
	}
}

export function brnDisabledRelays<Value, Cause, Change, Touch>(
	disabled: boolean,
	context: BrnFormControlContext<Value>,
): readonly Command<Value, Cause, Change, Touch>[] {
	switch (context.governance.kind) {
		case 'own': {
			return [
				{ type: 'relay-disabled', disabled },
				{ type: 'report-field-disabled', disabled },
			];
		}
		case 'governed': {
			return [{ type: 'relay-disabled', disabled }];
		}
	}
}

export function brnFieldRendered<Value, Cause, Change, Touch>(
	state: BrnFormControlConfiguring<Value, Change, Touch> | BrnFormControlReady<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	switch (context.governance.kind) {
		case 'own': {
			return { state, commands: [{ type: 'report-field-value', value: state.value }], result: ACCEPTED };
		}
		case 'governed': {
			return { state, commands: [], result: IGNORED };
		}
	}
}
