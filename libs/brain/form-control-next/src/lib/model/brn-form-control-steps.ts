import { brnChangeAnnounced, brnChangeCanceled, brnChangeProposed } from './brn-form-control-changes';
import type {
	BrnFormControlCommand,
	BrnFormControlConfiguring,
	BrnFormControlContext,
	BrnFormControlEvent,
	BrnFormControlLabel,
	BrnFormControlLabelRef,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlState,
	BrnFormControlStep,
} from './brn-form-control-model';
import { brnOwnerTouchListener } from './brn-form-control-owner';
import { brnSettingsAfter } from './brn-form-control-settings';
import { brnSettingsDisabled } from './brn-form-control-views';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;
type Event<Value, Cause, Change, Touch> = BrnFormControlEvent<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };

function stay<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> {
	return { state, commands: [], result: IGNORED };
}

function moved<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	commands: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] = [],
): Step<Value, Cause, Change, Touch> {
	return { state, commands, result: ACCEPTED };
}

function configuring<Value, Cause, Change, Touch>(
	state: BrnFormControlConfiguring<Value, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (event.type) {
		case 'default-value-input-changed': {
			return state.owner.kind === 'self'
				? moved({ ...state, value: event.value, initialValue: event.value })
				: stay(state);
		}
		case 'initialised': {
			return moved({
				...state,
				kind: 'ready',
				touched: false,
				focus: { kind: 'blurred' },
				pending: { kind: 'none' },
				proposals: 0,
				label: { kind: 'none' },
			});
		}
		case 'destroyed': {
			return moved({ kind: 'destroyed' });
		}
		case 'value-input-changed':
		case 'form-value-written':
		case 'program-value-set':
		case 'disabled-input-changed':
		case 'form-disabled-changed':
		case 'upstream-disabled-changed':
		case 'readonly-input-changed':
		case 'form-change-registered':
		case 'form-touch-registered':
		case 'id-input-changed':
		case 'rendered':
		case 'label-resolved':
		case 'change-proposed':
		case 'change-canceled':
		case 'change-announced':
		case 'focused':
		case 'blurred': {
			const change = brnSettingsAfter(state, event, context);
			if (change === null) return stay(state);
			const next = { ...state, ...change };
			return moved({ ...next, initialValue: next.value });
		}
	}
}

function settingsChanged<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	const change = brnSettingsAfter(state, event, context);
	if (change === null) return stay(state);
	const next: Ready<Value, Cause, Change, Touch> = { ...state, ...change };
	const now = brnSettingsDisabled(next);
	if (brnSettingsDisabled(state) === now) return moved(next);
	const settled: Ready<Value, Cause, Change, Touch> = now ? { ...next, focus: { kind: 'blurred' } } : next;
	switch (settled.label.kind) {
		case 'none': {
			return moved(settled);
		}
		case 'marked': {
			return moved(settled, [{ type: 'mark-label', id: settled.label.id, disabled: now }]);
		}
	}
}

function labelResolved<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	found: BrnFormControlLabelRef | null,
): Step<Value, Cause, Change, Touch> {
	const mark: BrnFormControlCommand<Value, Cause, Change, Touch>[] =
		found === null
			? []
			: [
					...(found.exists ? [] : [{ type: 'assign-label-id' as const, id: found.id }]),
					{ type: 'mark-label', id: found.id, disabled: brnSettingsDisabled(state) },
				];
	const label: BrnFormControlLabel =
		found === null ? { kind: 'none' } : { kind: 'marked', id: found.id, generated: !found.exists };
	switch (state.label.kind) {
		case 'none': {
			if (found === null) return stay(state);
			return moved({ ...state, label }, mark);
		}
		case 'marked': {
			if (found !== null && found.id === state.label.id) return stay(state);
			const unmark = { type: 'unmark-label' as const, id: state.label.id, generated: state.label.generated };
			return moved({ ...state, label }, [unmark, ...mark]);
		}
	}
}

function blurred<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> {
	switch (state.focus.kind) {
		case 'blurred': {
			return stay(state);
		}
		case 'focused': {
			const listener = brnOwnerTouchListener(state.owner);
			return moved({ ...state, focus: { kind: 'blurred' }, touched: true }, [
				...(listener === null ? [] : [{ type: 'report-touched' as const, listener }]),
				{ type: 'emit-touched' },
			]);
		}
	}
}

function destroyed<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> {
	switch (state.label.kind) {
		case 'none': {
			return moved({ kind: 'destroyed' });
		}
		case 'marked': {
			return moved({ kind: 'destroyed' }, [
				{ type: 'unmark-label', id: state.label.id, generated: state.label.generated },
			]);
		}
	}
}

function ready<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (event.type) {
		case 'value-input-changed':
		case 'form-value-written':
		case 'program-value-set':
		case 'disabled-input-changed':
		case 'form-disabled-changed':
		case 'upstream-disabled-changed':
		case 'readonly-input-changed':
		case 'form-change-registered':
		case 'form-touch-registered': {
			return settingsChanged(state, event, context);
		}
		case 'default-value-input-changed':
		case 'initialised': {
			return stay(state);
		}
		case 'id-input-changed': {
			return moved(state, [{ type: 'await-render' }]);
		}
		case 'rendered': {
			return moved(state, [{ type: 'resolve-label' }]);
		}
		case 'label-resolved': {
			return labelResolved(state, event.label);
		}
		case 'change-proposed': {
			return brnChangeProposed(state, { value: event.value, cause: event.cause }, context);
		}
		case 'change-canceled': {
			return brnChangeCanceled(state, event.id, context);
		}
		case 'change-announced': {
			return brnChangeAnnounced(state, event.id, context);
		}
		case 'focused': {
			return brnSettingsDisabled(state)
				? stay(state)
				: moved({ ...state, focus: { kind: 'focused', visible: event.visible } });
		}
		case 'blurred': {
			return blurred(state);
		}
		case 'destroyed': {
			return destroyed(state);
		}
	}
}

function stepped<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (state.kind) {
		case 'destroyed': {
			return stay(state);
		}
		case 'configuring': {
			return configuring(state, event, context);
		}
		case 'ready': {
			return ready(state, event, context);
		}
	}
}

interface Relayed<Value> {
	readonly value: Value;
	readonly disabled: boolean;
}

function relayedOf<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
): Relayed<Value> | null {
	switch (state.kind) {
		case 'destroyed': {
			return null;
		}
		case 'configuring':
		case 'ready': {
			return { value: state.value, disabled: brnSettingsDisabled(state) };
		}
	}
}

export function nextBrnFormControlState<Value, Cause, Change, Touch>(
	state: BrnFormControlState<Value, Cause, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	const step = stepped(state, event, context);
	const before = relayedOf(state);
	const after = relayedOf(step.state);
	if (before === null || after === null) return step;
	const relays: BrnFormControlCommand<Value, Cause, Change, Touch>[] = [
		...(context.equal(before.value, after.value) ? [] : [{ type: 'relay-value' as const, value: after.value }]),
		...(before.disabled === after.disabled ? [] : [{ type: 'relay-disabled' as const, disabled: after.disabled }]),
	];
	return relays.length === 0 ? step : { ...step, commands: [...step.commands, ...relays] };
}
