import { brnValueRelayed } from './brn-form-control-field';
import type {
	BrnFormControlCommand,
	BrnFormControlContext,
	BrnFormControlHeard,
	BrnFormControlHeldWrite,
	BrnFormControlLastTold,
	BrnFormControlOutcome,
	BrnFormControlProposal,
	BrnFormControlReady,
	BrnFormControlReported,
	BrnFormControlResult,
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

export type BrnFormControlReadyStep<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch> & {
	readonly state: Ready<Value, Cause, Change, Touch>;
};

export interface BrnFormControlReport<Value, Cause, Change> {
	readonly id: number;
	readonly listener: Change;
	readonly value: Value;
	readonly settle: BrnFormControlSettle | null;
	readonly reported: BrnFormControlReported;
	readonly role: BrnFormControlLastTold['role'];
	readonly queued: readonly BrnFormControlProposal<Value, Cause>[];
}

export interface BrnFormControlReporting<Value, Cause, Change, Touch> {
	readonly state: Ready<Value, Cause, Change, Touch>;
	readonly command: Command<Value, Cause, Change, Touch>;
}

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
export const BRN_HEARD_EVERYTHING: BrnFormControlHeard = { kind: 'everything' };
export const BRN_NOTHING_HELD: BrnFormControlHeldWrite<never> = { kind: 'none' };

export function brnReporting<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	report: BrnFormControlReport<Value, Cause, Change>,
): BrnFormControlReporting<Value, Cause, Change, Touch> {
	const { id, listener, value, settle, reported, role, queued } = report;
	return {
		state: {
			...state,
			pending: {
				kind: 'reporting',
				id,
				value,
				settle,
				reported,
				told: { ...brnToldOf(state), role },
				held: BRN_NOTHING_HELD,
				queued,
			},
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

export function brnChangeEnded<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	queued: readonly BrnFormControlProposal<Value, Cause>[],
	commands: readonly Command<Value, Cause, Change, Touch>[],
): BrnFormControlReadyStep<Value, Cause, Change, Touch> {
	if (queued.length === 0) return { state: { ...state, pending: { kind: 'none' } }, commands, result: ACCEPTED };
	return {
		state: {
			...state,
			pending: { kind: 'resuming', turn: 'next', held: BRN_NOTHING_HELD, heard: BRN_HEARD_EVERYTHING, queued },
		},
		commands: [{ type: 'resume-queue' }, ...commands],
		result: ACCEPTED,
	};
}

export interface BrnFormControlEnding<Value, Cause, Change, Touch> {
	readonly reported: BrnFormControlReported;
	readonly told: BrnFormControlLastTold;
	readonly held: BrnFormControlHeldWrite<Value>;
	readonly queued: readonly BrnFormControlProposal<Value, Cause>[];
	readonly commands: readonly Command<Value, Cause, Change, Touch>[];
}

function sameTold(a: BrnFormControlTold, b: BrnFormControlTold): boolean {
	return a.disabled === b.disabled && a.readonly === b.readonly && a.own === b.own;
}

export function brnHeardOf(told: BrnFormControlLastTold, now: BrnFormControlTold): BrnFormControlHeard {
	return sameTold(told, now) ? BRN_HEARD_EVERYTHING : { kind: 'only', told };
}

export function brnReportEnded<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	{ reported, told, held, queued, commands }: BrnFormControlEnding<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	const heard = brnHeardOf(told, brnToldOf(state));
	const ended: Ready<Value, Cause, Change, Touch> = {
		...state,
		pending: { kind: 'resuming', turn: 'next', held, heard, queued },
	};
	const steps: readonly Command<Value, Cause, Change, Touch>[] = [
		...(held.kind === 'value' ? [{ type: 'release-held-write' as const }] : []),
		{ type: 'resume-queue' },
		...commands,
	];
	if (reported.kind === 'equal' || !reported.changes) return { state: ended, commands: steps, result: ACCEPTED };
	return { ...brnValueRelayed(ended, context, 'proposed', steps), result: ACCEPTED };
}
