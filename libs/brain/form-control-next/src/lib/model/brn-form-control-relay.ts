import { brnOwnDisabledReports, brnValueRelayed } from './brn-form-control-field';
import type {
	BrnFormControlCommand,
	BrnFormControlConfiguring,
	BrnFormControlContext,
	BrnFormControlEvent,
	BrnFormControlLastTold,
	BrnFormControlReady,
	BrnFormControlState,
	BrnFormControlStep,
	BrnFormControlTold,
} from './brn-form-control-model';
import { brnToldOf } from './brn-form-control-reporting';
import { type BrnFormControlSourcedStep, brnFormWriteSeen } from './brn-form-control-source';
import { brnSameWithStart } from './brn-form-control-start';

type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;
type Live<Value, Cause, Change, Touch> =
	BrnFormControlConfiguring<Value, Change, Touch> | BrnFormControlReady<Value, Cause, Change, Touch>;

function toldTo<Value, Cause, Change, Touch>(state: Live<Value, Cause, Change, Touch>): BrnFormControlTold {
	if (state.kind === 'configuring') return brnToldOf(state);
	switch (state.pending.kind) {
		case 'none':
		case 'announcing':
		case 'governing': {
			return brnToldOf(state);
		}
		case 'reporting': {
			return state.pending.told;
		}
		case 'resuming': {
			return state.pending.heard.kind === 'only' ? state.pending.heard.told : brnToldOf(state);
		}
	}
}

function roleOf<Value, Cause, Change, Touch>(
	state: Live<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): BrnFormControlLastTold['role'] {
	if (state.kind === 'configuring') return context.governance.kind;
	switch (state.pending.kind) {
		case 'none':
		case 'announcing':
		case 'governing': {
			return context.governance.kind;
		}
		case 'reporting': {
			return state.pending.told.role;
		}
		case 'resuming': {
			return state.pending.heard.kind === 'only' ? state.pending.heard.told.role : context.governance.kind;
		}
	}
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
		case 'written': {
			return brnSameWithStart(context, context.start).equal(before, state.value)
				? step
				: { ...step, ...brnValueRelayed(state, context, source, step.commands) };
		}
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
	const before = toldTo(state);
	const after = toldTo(written.state);
	const valued = valueRelayed({ step, source }, state.value, written.state, context);
	const relays: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] = [
		...(before.disabled === after.disabled ? [] : [{ type: 'relay-disabled' as const, disabled: after.disabled }]),
		...(before.readonly === after.readonly ? [] : [{ type: 'relay-readonly' as const, readonly: after.readonly }]),
		...(before.own === after.own
			? []
			: brnOwnDisabledReports<Value, Cause, Change, Touch>(after.own, roleOf(state, context))),
	];
	return relays.length === 0 ? valued : { ...valued, commands: [...valued.commands, ...relays] };
}
