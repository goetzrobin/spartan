import { brnOwnDisabledReports, brnValueRelayed } from './brn-form-control-field';
import type {
	BrnFormControlCommand,
	BrnFormControlConfiguring,
	BrnFormControlContext,
	BrnFormControlEvent,
	BrnFormControlReady,
	BrnFormControlState,
	BrnFormControlStep,
} from './brn-form-control-model';
import { type BrnFormControlSourcedStep, brnFormWriteSeen } from './brn-form-control-source';
import { brnSettingsDisabled, brnSettingsOwnDisabled } from './brn-form-control-views';

type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;
type Live<Value, Cause, Change, Touch> =
	BrnFormControlConfiguring<Value, Change, Touch> | BrnFormControlReady<Value, Cause, Change, Touch>;

interface Relayed<Value> {
	readonly value: Value;
	readonly disabled: boolean;
	readonly readonly: boolean;
	readonly own: boolean;
}

function relayedOf<Value, Cause, Change, Touch>(state: Live<Value, Cause, Change, Touch>): Relayed<Value> {
	return {
		value: state.value,
		disabled: brnSettingsDisabled(state),
		readonly: state.readonly,
		own: brnSettingsOwnDisabled(state),
	};
}

function valueRelayed<Value, Cause, Change, Touch>(
	{ step, source }: BrnFormControlSourcedStep<Value, Cause, Change, Touch>,
	before: Value,
	state: Live<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (source) {
		case 'kept': {
			return step;
		}
		case 'written':
		case 'proposed': {
			return context.equal(before, state.value)
				? step
				: { ...step, ...brnValueRelayed(state, context, source, step.commands) };
		}
	}
}

export function brnChangesRelayed<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	{ step: raw, source }: BrnFormControlSourcedStep<Value, Cause, Change, Touch>,
	event: BrnFormControlEvent<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	if (state.kind === 'destroyed' || raw.state.kind === 'destroyed') return raw;
	const written = brnFormWriteSeen(state, raw.state, event);
	const step = { ...raw, state: written.state, commands: [...raw.commands, ...written.commands] };
	const before = relayedOf(state);
	const after = relayedOf(written.state);
	const valued = valueRelayed({ step, source }, before.value, written.state, context);
	const relays: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] = [
		...(before.disabled === after.disabled ? [] : [{ type: 'relay-disabled' as const, disabled: after.disabled }]),
		...(before.readonly === after.readonly ? [] : [{ type: 'relay-readonly' as const, readonly: after.readonly }]),
		...(before.own === after.own ? [] : brnOwnDisabledReports<Value, Cause, Change, Touch>(after.own, context)),
	];
	return relays.length === 0 ? valued : { ...valued, commands: [...valued.commands, ...relays] };
}
