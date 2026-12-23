import type {
	BrnFormControlCommand,
	BrnFormControlConfiguring,
	BrnFormControlContext,
	BrnFormControlFieldReport,
	BrnFormControlLastTold,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlStep,
	BrnFormControlValueSource,
} from './brn-form-control-model';
import { brnEmptyAsStart } from './brn-form-control-start';

type Command<Value, Cause, Change, Touch> = BrnFormControlCommand<Value, Cause, Change, Touch>;
type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;
type Reporting<Value, Cause, Change, Touch> =
	BrnFormControlConfiguring<Value, Change, Touch> | BrnFormControlReady<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };
const NONE: BrnFormControlFieldReport = { kind: 'none' };
const AWAITING: BrnFormControlFieldReport = { kind: 'awaiting-render' };

export interface BrnFormControlRelayed<State, Value, Cause, Change, Touch> {
	readonly state: State;
	readonly commands: readonly Command<Value, Cause, Change, Touch>[];
}

export function brnValueRelayed<Value, Cause, Change, Touch, State extends Reporting<Value, Cause, Change, Touch>>(
	state: State,
	context: BrnFormControlContext<Value>,
	source: BrnFormControlValueSource,
	commands: readonly Command<Value, Cause, Change, Touch>[],
): BrnFormControlRelayed<State, Value, Cause, Change, Touch> {
	const relay: Command<Value, Cause, Change, Touch> = { type: 'relay-value', value: state.value, source };
	switch (context.governance.kind) {
		case 'governed': {
			return { state, commands: [...commands, relay] };
		}
		case 'own': {
			switch (state.fieldReport.kind) {
				case 'awaiting-render': {
					return { state, commands: [...commands, relay] };
				}
				case 'none': {
					return {
						state: { ...state, fieldReport: AWAITING },
						commands: [{ type: 'await-field-render' }, ...commands, relay],
					};
				}
			}
		}
	}
}

export function brnOwnDisabledReports<Value, Cause, Change, Touch>(
	disabled: boolean,
	role: BrnFormControlLastTold['role'],
): readonly Command<Value, Cause, Change, Touch>[] {
	switch (role) {
		case 'own': {
			return [{ type: 'report-field-disabled', disabled }];
		}
		case 'governed': {
			return [];
		}
	}
}

export function brnFieldRendered<Value, Cause, Change, Touch>(
	state: Reporting<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (state.fieldReport.kind) {
		case 'none': {
			return { state, commands: [], result: IGNORED };
		}
		case 'awaiting-render': {
			const settled = { ...state, fieldReport: NONE };
			switch (context.governance.kind) {
				case 'own': {
					return {
						state: settled,
						commands: [{ type: 'report-field-value', value: brnEmptyAsStart(state.value, context.start) }],
						result: ACCEPTED,
					};
				}
				case 'governed': {
					return { state: settled, commands: [], result: ACCEPTED };
				}
			}
		}
	}
}
