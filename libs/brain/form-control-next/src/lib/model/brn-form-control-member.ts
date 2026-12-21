export type BrnHiddenInputShape = 'collapsed' | 'grown';

export type BrnHiddenInputType = 'hidden' | null;

export interface BrnHiddenInputFacts {
	readonly inField: boolean;
	readonly named: boolean;
	readonly autoCompleted: boolean;
	readonly required: boolean;
	readonly focusable: boolean;
}

export type BrnFormControlInputRole = 'hidden-value' | 'native';

export type BrnFormControlInputOwner = 'own-control' | 'nested-control';

export type BrnFormControlMemberState<Input> =
	| { readonly kind: 'none' }
	| { readonly kind: 'registered'; readonly input: Input; readonly shape: BrnHiddenInputShape };

export type BrnFormControlMemberEvent<Input> =
	| {
			readonly type: 'member-registered';
			readonly input: Input;
			readonly role: BrnFormControlInputRole;
			readonly owner: BrnFormControlInputOwner;
	  }
	| { readonly type: 'member-unregistered'; readonly input: Input }
	| { readonly type: 'invalid-reported'; readonly input: Input };

export type BrnFormControlMemberOutsideEvent = never;

export interface BrnFormControlMemberStep<Input> {
	readonly state: BrnFormControlMemberState<Input>;
	readonly commands: readonly never[];
	readonly result: null;
}

export const BRN_FORM_CONTROL_NO_MEMBER: { readonly kind: 'none' } = { kind: 'none' };

export function brnHiddenInputType(facts: BrnHiddenInputFacts): BrnHiddenInputType {
	const takesPart = facts.inField || facts.named || facts.autoCompleted || facts.required || facts.focusable;
	return takesPart ? null : 'hidden';
}

function stepped<Input>(state: BrnFormControlMemberState<Input>): BrnFormControlMemberStep<Input> {
	return { state, commands: [], result: null };
}

function registering<Input>(
	state: BrnFormControlMemberState<Input>,
	event: Extract<BrnFormControlMemberEvent<Input>, { readonly type: 'member-registered' }>,
): BrnFormControlMemberStep<Input> {
	if (event.role !== 'hidden-value' || event.owner !== 'own-control') return stepped(state);
	return stepped({ kind: 'registered', input: event.input, shape: 'collapsed' });
}

function unregistered<Input>(
	state: Extract<BrnFormControlMemberState<Input>, { readonly kind: 'none' }>,
	event: BrnFormControlMemberEvent<Input>,
): BrnFormControlMemberStep<Input> {
	switch (event.type) {
		case 'member-registered': {
			return registering(state, event);
		}
		case 'member-unregistered':
		case 'invalid-reported': {
			return stepped(state);
		}
	}
}

function registered<Input>(
	state: Extract<BrnFormControlMemberState<Input>, { readonly kind: 'registered' }>,
	event: BrnFormControlMemberEvent<Input>,
): BrnFormControlMemberStep<Input> {
	switch (event.type) {
		case 'member-registered': {
			return registering(state, event);
		}
		case 'member-unregistered': {
			return stepped(event.input === state.input ? BRN_FORM_CONTROL_NO_MEMBER : state);
		}
		case 'invalid-reported': {
			return stepped(event.input === state.input ? { ...state, shape: 'grown' } : state);
		}
	}
}

export function nextBrnFormControlMember<Input>(
	state: BrnFormControlMemberState<Input>,
	event: BrnFormControlMemberEvent<Input>,
): BrnFormControlMemberStep<Input> {
	switch (state.kind) {
		case 'none': {
			return unregistered(state, event);
		}
		case 'registered': {
			return registered(state, event);
		}
	}
}

export function brnFormControlMemberInput<Input>(state: BrnFormControlMemberState<Input>): Input | null {
	return state.kind === 'registered' ? state.input : null;
}

export function brnFormControlMemberShape<Input>(
	state: BrnFormControlMemberState<Input>,
	input: Input,
): BrnHiddenInputShape {
	return state.kind === 'registered' && state.input === input ? state.shape : 'collapsed';
}
