import type { BrnPopoverChangeReason } from '@spartan-ng/brain/popover-next';
import type {
	BrnFormControlCommand,
	BrnFormControlEvent,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlStep,
} from './brn-form-control-model';
import { brnOwnerTouchListener } from './brn-form-control-owner';

export type BrnFormControlPopupEvent = Extract<
	BrnFormControlEvent<never, never, never, never>,
	{ readonly type: 'popup-opened' | 'popup-closed' }
>;

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };

export function brnTouchedCommands<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] {
	const listener = brnOwnerTouchListener(state.owner);
	return [
		...(listener === null ? [] : [{ type: 'report-touched' as const, listener }]),
		{ type: 'emit-touched' },
		{ type: 'report-field-blurred' },
	];
}

export function brnPopupCloseLeavesControl(reason: BrnPopoverChangeReason): boolean {
	switch (reason) {
		case 'focus-out':
		case 'outside-press': {
			return true;
		}
		case 'trigger-press':
		case 'trigger-hover':
		case 'trigger-focus':
		case 'escape-key':
		case 'close-watcher':
		case 'close-press':
		case 'imperative-action':
		case 'disabled':
		case 'sibling-open':
		case 'none':
		case 'scroll':
		case 'window-resize':
		case 'cancel-open':
		case 'item-press':
		case 'input-change':
		case 'input-press':
		case 'input-clear':
		case 'list-navigation':
		case 'swipe': {
			return false;
		}
	}
}

export function brnPopupOpened<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> {
	switch (state.popup) {
		case 'open': {
			return { state, commands: [], result: IGNORED };
		}
		case 'closed': {
			return { state: { ...state, popup: 'open' }, commands: [], result: ACCEPTED };
		}
	}
}

export function brnPopupClosed<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	reason: BrnPopoverChangeReason,
): Step<Value, Cause, Change, Touch> {
	switch (state.popup) {
		case 'closed': {
			return { state, commands: [], result: IGNORED };
		}
		case 'open': {
			if (!brnPopupCloseLeavesControl(reason)) {
				return { state: { ...state, popup: 'closed' }, commands: [], result: ACCEPTED };
			}
			return {
				state: { ...state, popup: 'closed', focus: { kind: 'blurred' }, touched: true },
				commands: brnTouchedCommands(state),
				result: ACCEPTED,
			};
		}
	}
}
