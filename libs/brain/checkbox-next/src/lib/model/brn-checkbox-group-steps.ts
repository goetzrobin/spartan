import type { BrnFormControlSettle } from '@spartan-ng/brain/form-control-next';
import type {
	BrnCheckboxGroupContext,
	BrnCheckboxGroupCycle,
	BrnCheckboxGroupEvent,
	BrnCheckboxGroupProposal,
	BrnCheckboxGroupState,
	BrnCheckboxGroupStep,
} from './brn-checkbox-group-model';
import { brnCheckboxGroupParentTargets } from './brn-checkbox-group-views';

type Live<Member> = Extract<BrnCheckboxGroupState<Member>, { readonly kind: 'live' }>;

function stay<Member, Cause>(state: BrnCheckboxGroupState<Member>): BrnCheckboxGroupStep<Member, Cause> {
	return { state, commands: [] };
}

function snapshotOf<Member>(state: Live<Member>, context: BrnCheckboxGroupContext<Member>): readonly string[] {
	switch (state.snapshot.kind) {
		case 'unset': {
			return context.value;
		}
		case 'set': {
			return state.snapshot.value;
		}
	}
}

function proposed<Member, Cause>(
	state: Live<Member>,
	proposal: Omit<BrnCheckboxGroupProposal, 'id'>,
	value: readonly string[],
	cause: Cause | null,
	settle: BrnFormControlSettle,
): BrnCheckboxGroupStep<Member, Cause> {
	const id = state.proposals + 1;
	return {
		state: { ...state, proposals: id, pending: [...state.pending, { ...proposal, id }] },
		commands: [{ type: 'propose-change', id, value, cause, settle }],
	};
}

function childToggled<Member, Cause>(
	state: Live<Member>,
	event: Extract<BrnCheckboxGroupEvent<Member, Cause>, { readonly type: 'child-toggled' }>,
	context: BrnCheckboxGroupContext<Member>,
): BrnCheckboxGroupStep<Member, Cause> {
	if (context.value.includes(event.value) === event.checked) {
		return { state, commands: [{ type: 'refuse-member', settle: event.settle }] };
	}
	const next = event.checked ? [...context.value, event.value] : context.value.filter((item) => item !== event.value);
	return proposed(state, { cycle: 'mixed', snapshot: next }, next, event.cause, event.settle);
}

function nextCycle(
	cycle: BrnCheckboxGroupCycle,
	all: readonly string[],
	none: readonly string[],
	snapshot: readonly string[],
): { readonly cycle: BrnCheckboxGroupCycle; readonly value: readonly string[] } {
	switch (cycle) {
		case 'mixed': {
			return { cycle: 'on', value: all };
		}
		case 'on': {
			return { cycle: 'off', value: none };
		}
		case 'off': {
			return { cycle: 'mixed', value: snapshot };
		}
	}
}

function parentToggled<Member, Cause>(
	state: Live<Member>,
	event: Extract<BrnCheckboxGroupEvent<Member, Cause>, { readonly type: 'parent-toggled' }>,
	context: BrnCheckboxGroupContext<Member>,
): BrnCheckboxGroupStep<Member, Cause> {
	const snapshot = snapshotOf(state, context);
	const targets = brnCheckboxGroupParentTargets(
		context.allValues,
		state.members.map((member) => context.facts(member)),
		snapshot,
	);
	switch (targets.mode) {
		case 'two-state': {
			const value = context.value.length === targets.all.length ? targets.none : targets.all;
			return proposed(state, { cycle: state.cycle, snapshot }, value, event.cause, event.settle);
		}
		case 'three-state': {
			const next = nextCycle(state.cycle, targets.all, targets.none, snapshot);
			return proposed(state, { cycle: next.cycle, snapshot }, next.value, event.cause, event.settle);
		}
	}
}

function settled<Member, Cause>(state: Live<Member>, id: number, taken: boolean): BrnCheckboxGroupStep<Member, Cause> {
	const answered = state.pending.find((proposal) => proposal.id === id);
	if (answered === undefined) return stay(state);
	const pending = state.pending.filter((proposal) => proposal.id !== id);
	return stay(
		taken
			? { ...state, cycle: answered.cycle, snapshot: { kind: 'set', value: answered.snapshot }, pending }
			: { ...state, pending },
	);
}

function live<Member, Cause>(
	state: Live<Member>,
	event: BrnCheckboxGroupEvent<Member, Cause>,
	context: BrnCheckboxGroupContext<Member>,
): BrnCheckboxGroupStep<Member, Cause> {
	switch (event.type) {
		case 'member-added': {
			return state.members.includes(event.member)
				? stay(state)
				: stay({ ...state, members: [...state.members, event.member] });
		}
		case 'member-removed': {
			return state.members.includes(event.member)
				? stay({ ...state, members: state.members.filter((member) => member !== event.member) })
				: stay(state);
		}
		case 'child-toggled': {
			return childToggled(state, event, context);
		}
		case 'parent-toggled': {
			return parentToggled(state, event, context);
		}
		case 'change-settled': {
			return settled(state, event.id, event.taken);
		}
		case 'display-changed': {
			return state.members.length === 0
				? stay(state)
				: { state, commands: [{ type: 'notify-members', members: state.members }] };
		}
		case 'disabled-changed': {
			return state.members.length === 0
				? stay(state)
				: {
						state,
						commands: [{ type: 'notify-members-disabled', members: state.members, disabled: event.disabled }],
					};
		}
		case 'destroyed': {
			return stay({ kind: 'destroyed' });
		}
	}
}

function refused<Member, Cause>(
	state: BrnCheckboxGroupState<Member>,
	event: BrnCheckboxGroupEvent<Member, Cause>,
): BrnCheckboxGroupStep<Member, Cause> {
	switch (event.type) {
		case 'child-toggled':
		case 'parent-toggled': {
			return { state, commands: [{ type: 'refuse-member', settle: event.settle }] };
		}
		case 'member-added':
		case 'member-removed':
		case 'change-settled':
		case 'display-changed':
		case 'disabled-changed':
		case 'destroyed': {
			return stay(state);
		}
	}
}

export function nextBrnCheckboxGroupState<Member, Cause>(
	state: BrnCheckboxGroupState<Member>,
	event: BrnCheckboxGroupEvent<Member, Cause>,
	context: BrnCheckboxGroupContext<Member>,
): BrnCheckboxGroupStep<Member, Cause> {
	switch (state.kind) {
		case 'destroyed': {
			return refused(state, event);
		}
		case 'live': {
			return live(state, event, context);
		}
	}
}
