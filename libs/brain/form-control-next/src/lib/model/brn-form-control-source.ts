import type {
	BrnFormControlCommand,
	BrnFormControlConfiguring,
	BrnFormControlEvent,
	BrnFormControlReady,
	BrnFormControlStep,
	BrnFormControlValueSource,
} from './brn-form-control-model';

type Live<Value, Cause, Change, Touch> =
	BrnFormControlConfiguring<Value, Change, Touch> | BrnFormControlReady<Value, Cause, Change, Touch>;

export interface BrnFormControlSourcedStep<Value, Cause, Change, Touch> {
	readonly step: BrnFormControlStep<Value, Cause, Change, Touch>;
	readonly source: 'kept' | BrnFormControlValueSource;
}

export function brnValueKept<Value, Cause, Change, Touch>(
	step: BrnFormControlStep<Value, Cause, Change, Touch>,
): BrnFormControlSourcedStep<Value, Cause, Change, Touch> {
	return { step, source: 'kept' };
}

export function brnValueWritten<Value, Cause, Change, Touch>(
	step: BrnFormControlStep<Value, Cause, Change, Touch>,
): BrnFormControlSourcedStep<Value, Cause, Change, Touch> {
	return { step, source: 'written' };
}

export function brnValueProposed<Value, Cause, Change, Touch>(
	step: BrnFormControlStep<Value, Cause, Change, Touch>,
): BrnFormControlSourcedStep<Value, Cause, Change, Touch> {
	return { step, source: 'proposed' };
}

export function brnFormWriteSeen<Value, Cause, Change, Touch, State extends Live<Value, Cause, Change, Touch>>(
	before: Live<Value, Cause, Change, Touch>,
	after: State,
	event: BrnFormControlEvent<Value, Cause, Change, Touch>,
): { readonly state: State; readonly commands: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] } {
	if (event.type !== 'form-value-written' || before.formWrite.kind === 'seen') return { state: after, commands: [] };
	return {
		state: { ...after, formWrite: { kind: 'seen' } },
		commands: [{ type: 'relay-form-written', value: event.value }],
	};
}
