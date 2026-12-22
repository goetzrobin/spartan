import { brnValueRelayed } from './brn-form-control-field';
import type {
	BrnFormControlCommand,
	BrnFormControlContext,
	BrnFormControlHeldWrite,
	BrnFormControlOutcome,
	BrnFormControlProposal,
	BrnFormControlReady,
	BrnFormControlReported,
	BrnFormControlSettle,
	BrnFormControlStep,
	BrnFormControlValueSource,
	BrnFormControlWrite,
} from './brn-form-control-model';
import { brnSettlement } from './brn-form-control-settlement';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Command<Value, Cause, Change, Touch> = BrnFormControlCommand<Value, Cause, Change, Touch>;
type Reported<Value, Cause, Change, Touch> = Omit<BrnFormControlStep<Value, Cause, Change, Touch>, 'state'> & {
	readonly state: Ready<Value, Cause, Change, Touch>;
};

export interface BrnFormControlReport<Value, Cause, Change> {
	readonly id: number;
	readonly listener: Change;
	readonly value: Value;
	readonly settle: BrnFormControlSettle | null;
	readonly reported: BrnFormControlReported<Value>;
	readonly queued: readonly BrnFormControlProposal<Value, Cause>[];
}

export interface BrnFormControlReporting<Value, Cause, Change, Touch> {
	readonly state: Ready<Value, Cause, Change, Touch>;
	readonly command: Command<Value, Cause, Change, Touch>;
}

const NOTHING_HELD: BrnFormControlHeldWrite<never> = { kind: 'none' };

export function brnReporting<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	report: BrnFormControlReport<Value, Cause, Change>,
): BrnFormControlReporting<Value, Cause, Change, Touch> {
	const { id, listener, value, settle, reported, queued } = report;
	return {
		state: { ...state, pending: { kind: 'reporting', id, value, settle, reported, held: NOTHING_HELD, queued } },
		command: { type: 'report-change', id, listener, value },
	};
}

export function brnWrittenValue<Value, Cause, Change, Touch>(state: Ready<Value, Cause, Change, Touch>): Value {
	switch (state.pending.kind) {
		case 'none':
		case 'announcing':
		case 'governing': {
			return state.value;
		}
		case 'reporting': {
			const { held } = state.pending;
			return held.kind === 'value' ? held.value : state.value;
		}
	}
}

function outcomeOf<Value>(reported: BrnFormControlReported<Value>, write: BrnFormControlWrite): BrnFormControlOutcome {
	switch (write) {
		case 'failed': {
			return 'failed';
		}
		case 'written': {
			return reported.kind === 'change' ? 'emitted' : 'equal';
		}
	}
}

export function brnReportedCommands<Value, Cause, Change, Touch>(
	value: Value,
	settle: BrnFormControlSettle | null,
	reported: BrnFormControlReported<Value>,
	write: BrnFormControlWrite,
): readonly Command<Value, Cause, Change, Touch>[] {
	const settled = brnSettlement<Value, Cause, Change, Touch>(settle, outcomeOf(reported, write));
	switch (reported.kind) {
		case 'equal': {
			return settled;
		}
		case 'change': {
			const touched: readonly Command<Value, Cause, Change, Touch>[] = reported.touches
				? [{ type: 'emit-touched' }]
				: [];
			switch (write) {
				case 'written': {
					return [{ type: 'emit-change', value }, ...touched, ...settled];
				}
				case 'failed': {
					return [...settled, ...touched];
				}
			}
		}
	}
}

function relayed<Value, Cause, Change, Touch>(
	step: Reported<Value, Cause, Change, Touch>,
	before: Value,
	context: BrnFormControlContext<Value>,
	source: BrnFormControlValueSource,
): Reported<Value, Cause, Change, Touch> {
	if (context.equal(before, step.state.value)) return step;
	return { ...step, ...brnValueRelayed(step.state, context, source, step.commands) };
}

export function brnReportEnded<Value, Cause, Change, Touch>(
	step: Reported<Value, Cause, Change, Touch>,
	reported: BrnFormControlReported<Value>,
	held: BrnFormControlHeldWrite<Value>,
	context: BrnFormControlContext<Value>,
): Reported<Value, Cause, Change, Touch> {
	const heard = reported.kind === 'change' ? relayed(step, reported.before, context, 'proposed') : step;
	if (held.kind === 'none') return heard;
	return relayed({ ...heard, state: { ...heard.state, value: held.value } }, heard.state.value, context, 'written');
}
