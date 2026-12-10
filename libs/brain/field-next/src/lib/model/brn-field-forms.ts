import { brnFieldUnfocusedIf } from './brn-field-basics';
import { brnFieldInterrupted, brnFieldTimerCanceled } from './brn-field-commit';
import type {
	BrnFieldCommand,
	BrnFieldEvent,
	BrnFieldFormsFacts,
	BrnFieldFormsSource,
	BrnFieldLive,
	BrnFieldResult,
	BrnFieldRevealCause,
	BrnFieldStep,
} from './brn-field-model';
import { BRN_FIELD_HIDDEN, BRN_FIELD_NATIVE_AGAIN, brnFieldFormsReveal, brnFieldRevealedBy } from './brn-field-reveal';
import { brnFieldFactsEqual, brnFieldSameBound } from './brn-field-validity';

const DISABLED = 'disabled';

type Live<Handle> = BrnFieldLive<Handle>;
type Step<Handle> = BrnFieldStep<Handle>;
type FormsEvent<Handle> = Extract<
	BrnFieldEvent<Handle>,
	{
		readonly type:
			| 'forms-observed'
			| 'forms-released'
			| 'forms-reset'
			| 'form-submitted'
			| 'form-submit-observed'
			| 'validation-requested'
			| 'validate-called';
	}
>;

const ACCEPTED: BrnFieldResult = { decision: 'accepted' };
const IGNORED: BrnFieldResult = { decision: 'ignored' };

function stay<Handle>(state: Live<Handle>): Step<Handle> {
	return { state, commands: [], result: IGNORED };
}

function bound<Handle>(source: string, facts: BrnFieldFormsFacts | null): BrnFieldCommand<Handle> {
	return {
		type: 'bind-forms-events',
		source,
		bound: facts === null ? null : { control: facts.control, form: facts.form },
	};
}

function rebound<Handle>(
	was: BrnFieldFormsSource,
	by: string,
	facts: BrnFieldFormsFacts,
): readonly BrnFieldCommand<Handle>[] {
	return brnFieldSameBound(was, facts) ? [] : [bound(by, facts)];
}

function observed<Handle>(state: Live<Handle>, by: string, facts: BrnFieldFormsFacts): Step<Handle> {
	switch (state.source.kind) {
		case 'forms': {
			if (brnFieldFactsEqual(state.source, facts)) return stay(state);
			const commands = rebound<Handle>(state.source, by, facts);
			return {
				state: {
					...state,
					reveal: brnFieldFormsReveal(state.reveal, state.source.submitted, facts),
					touched: facts.touched,
					dirty: facts.dirty,
					filled: facts.filled,
					focus: brnFieldUnfocusedIf(state.focus, facts.status === DISABLED),
					source: { kind: 'forms', by, ...facts },
				},
				commands,
				result: ACCEPTED,
			};
		}
		case 'native': {
			return {
				state: {
					...brnFieldInterrupted(state),
					reveal: brnFieldFormsReveal(state.reveal, false, facts),
					touched: facts.touched,
					dirty: facts.dirty,
					filled: facts.filled,
					focus: brnFieldUnfocusedIf(state.focus, facts.status === DISABLED),
					validity: { kind: 'unchecked' },
					source: { kind: 'forms', by, ...facts },
				},
				commands: [...brnFieldTimerCanceled(state), bound(by, facts)],
				result: ACCEPTED,
			};
		}
	}
}

function revealed<Handle>(state: Live<Handle>, cause: BrnFieldRevealCause): Step<Handle> {
	const reveal = brnFieldRevealedBy(state.reveal, cause);
	return reveal === state.reveal ? stay(state) : { state: { ...state, reveal }, commands: [], result: ACCEPTED };
}

export function brnFieldClaimsForms<Handle>(state: Live<Handle>, binding: string): boolean {
	switch (state.control.kind) {
		case 'registered': {
			return state.control.formsBy === binding;
		}
		case 'none': {
			return state.source.kind === 'native' || state.source.by === binding;
		}
	}
}

export function brnFieldHolds<Handle>(state: Live<Handle>, binding: string): boolean {
	return state.source.kind === 'forms' && state.source.by === binding;
}

export function brnFieldFormsDisplaced<Handle>(state: Live<Handle>, owner: string): string | null {
	return state.source.kind === 'forms' && !brnFieldHolds(state, owner) ? state.source.by : null;
}

export function brnFieldOfferClaim<Handle>(except: string): BrnFieldCommand<Handle> {
	return { type: 'offer-forms-claim', except };
}

export interface BrnFieldRelease<Handle> {
	readonly state: typeof BRN_FIELD_NATIVE_AGAIN;
	readonly commands: readonly BrnFieldCommand<Handle>[];
}

export function brnFieldReleasedToNative<Handle>(holder: string): BrnFieldRelease<Handle> {
	return { state: BRN_FIELD_NATIVE_AGAIN, commands: [bound(holder, null), brnFieldOfferClaim<Handle>(holder)] };
}

export function brnFieldFormsStep<Handle>(state: Live<Handle>, event: FormsEvent<Handle>): Step<Handle> {
	switch (event.type) {
		case 'forms-observed': {
			if (!brnFieldClaimsForms(state, event.source)) return stay(state);
			return observed(state, event.source, event.facts);
		}
		case 'forms-released': {
			if (!brnFieldHolds(state, event.source)) return stay(state);
			const release = brnFieldReleasedToNative<Handle>(event.source);
			return { state: { ...state, ...release.state }, commands: release.commands, result: ACCEPTED };
		}
		case 'forms-reset': {
			if (!brnFieldHolds(state, event.source)) return stay(state);
			return state.reveal.kind === 'hidden'
				? stay(state)
				: { state: { ...state, reveal: BRN_FIELD_HIDDEN }, commands: [], result: ACCEPTED };
		}
		case 'form-submitted': {
			return state.source.kind === 'native' ? stay(state) : revealed(state, 'submit');
		}
		case 'form-submit-observed': {
			if (!brnFieldHolds(state, event.source) || state.source.kind === 'native' || state.source.tracksSubmit) {
				return stay(state);
			}
			return revealed(state, 'submit');
		}
		case 'validation-requested':
		case 'validate-called': {
			return state.source.kind === 'native' ? stay(state) : revealed(state, 'request');
		}
	}
}
