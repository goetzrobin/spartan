import { brnFieldInterrupted, brnFieldTimerCanceled } from './brn-field-commit';
import type { BrnFieldEvent, BrnFieldFormsFacts, BrnFieldLive, BrnFieldResult, BrnFieldStep } from './brn-field-model';
import { brnFieldFactsEqual } from './brn-field-validity';

type Live<Handle> = BrnFieldLive<Handle>;
type Step<Handle> = BrnFieldStep<Handle>;
type FormsEvent<Handle> = Extract<
	BrnFieldEvent<Handle>,
	{
		readonly type: 'forms-observed' | 'forms-released' | 'form-submitted' | 'validation-requested';
	}
>;

const ACCEPTED: BrnFieldResult = { decision: 'accepted' };
const IGNORED: BrnFieldResult = { decision: 'ignored' };

function stay<Handle>(state: Live<Handle>): Step<Handle> {
	return { state, commands: [], result: IGNORED };
}

function pristine(facts: BrnFieldFormsFacts): boolean {
	return !facts.touched && !facts.dirty;
}

function observed<Handle>(state: Live<Handle>, facts: BrnFieldFormsFacts): Step<Handle> {
	switch (state.source.kind) {
		case 'forms': {
			if (brnFieldFactsEqual(state.source, facts)) return stay(state);
			const went = pristine(facts) && !pristine(state.source);
			return {
				state: {
					...state,
					submitted: state.submitted && !went,
					revealed: state.revealed && !went,
					touched: facts.touched,
					dirty: facts.dirty,
					filled: facts.filled,
					source: { kind: 'forms', ...facts },
				},
				commands: [],
				result: ACCEPTED,
			};
		}
		case 'native': {
			return {
				state: {
					...brnFieldInterrupted(state),
					touched: facts.touched,
					dirty: facts.dirty,
					filled: facts.filled,
					validity: { kind: 'unchecked' },
					source: { kind: 'forms', ...facts },
				},
				commands: brnFieldTimerCanceled(state),
				result: ACCEPTED,
			};
		}
	}
}

export function brnFieldOwnSource<Handle>(state: Live<Handle>, source: string): boolean {
	return state.control.kind === 'none' || state.control.source === source;
}

export function brnFieldFormsStep<Handle>(state: Live<Handle>, event: FormsEvent<Handle>): Step<Handle> {
	switch (event.type) {
		case 'forms-observed': {
			if (!brnFieldOwnSource(state, event.source)) return stay(state);
			return observed(state, event.facts);
		}
		case 'forms-released': {
			if (state.source.kind === 'native' || !brnFieldOwnSource(state, event.source)) return stay(state);
			return {
				state: { ...state, source: { kind: 'native' }, submitted: false, revealed: false },
				commands: [],
				result: ACCEPTED,
			};
		}
		case 'form-submitted': {
			if (state.source.kind === 'native' || state.submitted) return stay(state);
			return { state: { ...state, submitted: true }, commands: [], result: ACCEPTED };
		}
		case 'validation-requested': {
			if (state.source.kind === 'native' || state.revealed) return stay(state);
			return { state: { ...state, revealed: true }, commands: [], result: ACCEPTED };
		}
	}
}
