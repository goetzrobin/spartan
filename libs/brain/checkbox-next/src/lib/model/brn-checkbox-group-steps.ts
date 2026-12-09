import type {
	BrnCheckboxGroupContext,
	BrnCheckboxGroupCycle,
	BrnCheckboxGroupEvent,
	BrnCheckboxGroupState,
	BrnCheckboxGroupStep,
} from './brn-checkbox-group-model';
import { brnCheckboxGroupParentTargets, brnCheckboxGroupSameValues } from './brn-checkbox-group-views';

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

function childToggled<Member, Cause>(
	state: Live<Member>,
	value: string,
	checked: boolean,
	cause: Cause | null,
	context: BrnCheckboxGroupContext<Member>,
): BrnCheckboxGroupStep<Member, Cause> {
	const next = checked ? [...context.value, value] : context.value.filter((item) => item !== value);
	return {
		state: { ...state, pending: { kind: 'proposed', value: next, cycle: 'mixed', snapshot: next } },
		commands: [{ type: 'propose-change', value: next, cause }],
	};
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
	cause: Cause | null,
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
			return {
				state: { ...state, pending: { kind: 'proposed', value, cycle: state.cycle, snapshot } },
				commands: [{ type: 'propose-change', value, cause }],
			};
		}
		case 'three-state': {
			const next = nextCycle(state.cycle, targets.all, targets.none, snapshot);
			return {
				state: { ...state, pending: { kind: 'proposed', value: next.value, cycle: next.cycle, snapshot } },
				commands: [{ type: 'propose-change', value: next.value, cause }],
			};
		}
	}
}

function settled<Member, Cause>(state: Live<Member>, value: readonly string[]): BrnCheckboxGroupStep<Member, Cause> {
	switch (state.pending.kind) {
		case 'none': {
			return stay(state);
		}
		case 'proposed': {
			if (!brnCheckboxGroupSameValues(state.pending.value, value)) return stay(state);
			return stay({
				...state,
				cycle: state.pending.cycle,
				snapshot: { kind: 'set', value: state.pending.snapshot },
				pending: { kind: 'none' },
			});
		}
	}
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
			return childToggled(state, event.value, event.checked, event.cause, context);
		}
		case 'parent-toggled': {
			return parentToggled(state, event.cause, context);
		}
		case 'change-settled': {
			return settled(state, event.value);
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

export function nextBrnCheckboxGroupState<Member, Cause>(
	state: BrnCheckboxGroupState<Member>,
	event: BrnCheckboxGroupEvent<Member, Cause>,
	context: BrnCheckboxGroupContext<Member>,
): BrnCheckboxGroupStep<Member, Cause> {
	switch (state.kind) {
		case 'destroyed': {
			return stay(state);
		}
		case 'live': {
			return live(state, event, context);
		}
	}
}
