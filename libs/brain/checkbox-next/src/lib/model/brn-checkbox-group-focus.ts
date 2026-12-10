import type { BrnCheckboxGroupEvent, BrnCheckboxGroupState, BrnCheckboxGroupStep } from './brn-checkbox-group-model';

type Live<Member, Cause> = Extract<BrnCheckboxGroupState<Member, Cause>, { readonly kind: 'live' }>;

export type BrnCheckboxGroupFocusEvent<Member, Cause> = Extract<
	BrnCheckboxGroupEvent<Member, Cause>,
	{ readonly type: 'member-focused' | 'member-blurred' | 'member-disabled-changed' }
>;

function stay<Member, Cause>(state: Live<Member, Cause>): BrnCheckboxGroupStep<Member, Cause> {
	return { state, commands: [] };
}

export function brnCheckboxGroupFocusStep<Member, Cause>(
	state: Live<Member, Cause>,
	event: BrnCheckboxGroupFocusEvent<Member, Cause>,
): BrnCheckboxGroupStep<Member, Cause> {
	switch (event.type) {
		case 'member-focused': {
			if (state.focused === event.member || !state.members.includes(event.member)) return stay(state);
			return stay({ ...state, focused: event.member });
		}
		case 'member-blurred': {
			return state.focused === event.member ? stay({ ...state, focused: null }) : stay(state);
		}
		case 'member-disabled-changed': {
			if (!event.disabled || state.focused !== event.member) return stay(state);
			return { state: { ...state, focused: null }, commands: [{ type: 'report-focus-lost' }] };
		}
	}
}
