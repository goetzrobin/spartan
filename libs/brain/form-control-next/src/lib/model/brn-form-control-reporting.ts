import { brnValueRelayed } from './brn-form-control-field';
import type {
	BrnFormControlCommand,
	BrnFormControlContext,
	BrnFormControlHeldWrite,
	BrnFormControlOutcome,
	BrnFormControlProposal,
	BrnFormControlReady,
	BrnFormControlReported,
	BrnFormControlSettings,
	BrnFormControlSettle,
	BrnFormControlStep,
	BrnFormControlTold,
	BrnFormControlWrite,
} from './brn-form-control-model';
import { brnSettlement } from './brn-form-control-settlement';
import { brnSettingsDisabled, brnSettingsOwnDisabled } from './brn-form-control-views';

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
	readonly reported: BrnFormControlReported;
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
		state: {
			...state,
			pending: { kind: 'reporting', id, value, settle, reported, told: brnToldOf(state), held: NOTHING_HELD, queued },
		},
		command: { type: 'report-change', id, listener, value },
	};
}

export function brnToldOf<Value, Change, Touch>(
	settings: BrnFormControlSettings<Value, Change, Touch>,
): BrnFormControlTold {
	return {
		disabled: brnSettingsDisabled(settings),
		readonly: settings.readonly,
		own: brnSettingsOwnDisabled(settings),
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

function outcomeOf(reported: BrnFormControlReported, write: BrnFormControlWrite): BrnFormControlOutcome {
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
	reported: BrnFormControlReported,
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

export function brnReportEnded<Value, Cause, Change, Touch>(
	step: Reported<Value, Cause, Change, Touch>,
	reported: BrnFormControlReported,
	held: BrnFormControlHeldWrite<Value>,
	context: BrnFormControlContext<Value>,
): Reported<Value, Cause, Change, Touch> {
	const release: readonly Command<Value, Cause, Change, Touch>[] =
		held.kind === 'none' ? [] : [{ type: 'release-held-write', value: held.value }];
	const commands = [...release, ...step.commands];
	if (reported.kind === 'equal' || !reported.changes) return { ...step, commands };
	return { ...step, ...brnValueRelayed(step.state, context, 'proposed', commands) };
}
