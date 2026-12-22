import type {
	BrnFormControlCommand,
	BrnFormControlOutcome,
	BrnFormControlReady,
	BrnFormControlSettle,
} from './brn-form-control-model';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Command<Value, Cause, Change, Touch> = BrnFormControlCommand<Value, Cause, Change, Touch>;

export function brnSettlement<Value, Cause, Change, Touch>(
	settle: BrnFormControlSettle | null,
	outcome: BrnFormControlOutcome,
): readonly Command<Value, Cause, Change, Touch>[] {
	return settle === null ? [] : [{ type: 'settle-proposal', settle, outcome }];
}

export function brnProposalRefused<Value, Cause, Change, Touch>(
	settle: BrnFormControlSettle | null,
): readonly Command<Value, Cause, Change, Touch>[] {
	return brnSettlement(settle, 'refused');
}

function waitingRefused<Value, Cause, Change, Touch>(
	waiting: readonly { readonly settle: BrnFormControlSettle | null }[],
): readonly Command<Value, Cause, Change, Touch>[] {
	return waiting.flatMap(({ settle }) => brnProposalRefused<Value, Cause, Change, Touch>(settle));
}

export function brnPendingDestroyed<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): readonly Command<Value, Cause, Change, Touch>[] {
	switch (state.pending.kind) {
		case 'none': {
			return [];
		}
		case 'announcing':
		case 'governing': {
			return waitingRefused([state.pending, ...state.pending.queued]);
		}
		case 'resuming': {
			return waitingRefused(state.pending.queued);
		}
		case 'reporting': {
			const { settle, queued } = state.pending;
			return [
				...brnSettlement<Value, Cause, Change, Touch>(settle, 'destroyed'),
				...waitingRefused<Value, Cause, Change, Touch>(queued),
			];
		}
	}
}
