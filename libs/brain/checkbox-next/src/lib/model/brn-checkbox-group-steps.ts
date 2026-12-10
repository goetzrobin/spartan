import { brnCheckboxGroupFocusStep } from './brn-checkbox-group-focus';
import type {
	BrnCheckboxGroupContext,
	BrnCheckboxGroupCycle,
	BrnCheckboxGroupEvent,
	BrnCheckboxGroupState,
	BrnCheckboxGroupStep,
	BrnCheckboxGroupToggle,
} from './brn-checkbox-group-model';
import { brnCheckboxGroupParentTargets } from './brn-checkbox-group-views';

type Live<Member, Cause> = Extract<BrnCheckboxGroupState<Member, Cause>, { readonly kind: 'live' }>;

interface LiveStep<Member, Cause> extends BrnCheckboxGroupStep<Member, Cause> {
	readonly state: Live<Member, Cause>;
}

function stay<Member, Cause>(state: BrnCheckboxGroupState<Member, Cause>): BrnCheckboxGroupStep<Member, Cause> {
	return { state, commands: [] };
}

function snapshotOf<Member, Cause>(
	state: Live<Member, Cause>,
	context: BrnCheckboxGroupContext<Member>,
): readonly string[] {
	switch (state.snapshot.kind) {
		case 'unset': {
			return context.value;
		}
		case 'set': {
			return state.snapshot.value;
		}
	}
}

interface Asked {
	readonly cycle: BrnCheckboxGroupCycle;
	readonly snapshot: readonly string[];
	readonly value: readonly string[];
}

function proposed<Member, Cause>(
	state: Live<Member, Cause>,
	asked: Asked,
	toggle: BrnCheckboxGroupToggle<Cause>,
): LiveStep<Member, Cause> {
	const id = state.proposals + 1;
	return {
		state: {
			...state,
			proposals: id,
			pending: { kind: 'asked', id, cycle: asked.cycle, snapshot: asked.snapshot, waiting: [] },
		},
		commands: [{ type: 'propose-change', id, value: asked.value, cause: toggle.cause, settle: toggle.settle }],
	};
}

function childToggled<Member, Cause>(
	state: Live<Member, Cause>,
	event: Extract<BrnCheckboxGroupToggle<Cause>, { readonly type: 'child-toggled' }>,
	context: BrnCheckboxGroupContext<Member>,
): LiveStep<Member, Cause> {
	if (context.value.includes(event.value) === event.checked) {
		return { state, commands: [{ type: 'refuse-member', settle: event.settle }] };
	}
	const next = event.checked ? [...context.value, event.value] : context.value.filter((item) => item !== event.value);
	return proposed(state, { cycle: 'mixed', snapshot: next, value: next }, event);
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
	state: Live<Member, Cause>,
	event: Extract<BrnCheckboxGroupToggle<Cause>, { readonly type: 'parent-toggled' }>,
	context: BrnCheckboxGroupContext<Member>,
): LiveStep<Member, Cause> {
	const snapshot = snapshotOf(state, context);
	const targets = brnCheckboxGroupParentTargets(
		context.allValues,
		state.members.map((member) => context.facts(member)),
		snapshot,
	);
	switch (targets.mode) {
		case 'two-state': {
			const value = context.value.length === targets.all.length ? targets.none : targets.all;
			return proposed(state, { cycle: state.cycle, snapshot, value }, event);
		}
		case 'three-state': {
			const next = nextCycle(state.cycle, targets.all, targets.none, snapshot);
			return proposed(state, { cycle: next.cycle, snapshot, value: next.value }, event);
		}
	}
}

function asked<Member, Cause>(
	state: Live<Member, Cause>,
	toggle: BrnCheckboxGroupToggle<Cause>,
	context: BrnCheckboxGroupContext<Member>,
): LiveStep<Member, Cause> {
	switch (toggle.type) {
		case 'child-toggled': {
			return childToggled(state, toggle, context);
		}
		case 'parent-toggled': {
			return parentToggled(state, toggle, context);
		}
	}
}

function answered<Member, Cause>(
	state: Live<Member, Cause>,
	waiting: readonly BrnCheckboxGroupToggle<Cause>[],
	context: BrnCheckboxGroupContext<Member>,
): LiveStep<Member, Cause> {
	const [first, ...rest] = waiting;
	if (first === undefined) return { state, commands: [] };
	const step = asked(state, first, context);
	switch (step.state.pending.kind) {
		case 'asked': {
			return {
				state: { ...step.state, pending: { ...step.state.pending, waiting: rest } },
				commands: step.commands,
			};
		}
		case 'none': {
			const after = answered(step.state, rest, context);
			return { state: after.state, commands: [...step.commands, ...after.commands] };
		}
	}
}

function toggled<Member, Cause>(
	state: Live<Member, Cause>,
	toggle: BrnCheckboxGroupToggle<Cause>,
	context: BrnCheckboxGroupContext<Member>,
): BrnCheckboxGroupStep<Member, Cause> {
	switch (state.pending.kind) {
		case 'none': {
			return asked(state, toggle, context);
		}
		case 'asked': {
			return stay({ ...state, pending: { ...state.pending, waiting: [...state.pending.waiting, toggle] } });
		}
	}
}

function settled<Member, Cause>(
	state: Live<Member, Cause>,
	event: Extract<BrnCheckboxGroupEvent<Member, Cause>, { readonly type: 'change-settled' }>,
	context: BrnCheckboxGroupContext<Member>,
): BrnCheckboxGroupStep<Member, Cause> {
	switch (state.pending.kind) {
		case 'none': {
			return stay(state);
		}
		case 'asked': {
			if (state.pending.id !== event.id) return stay(state);
			const { cycle, snapshot, waiting } = state.pending;
			const idle: Live<Member, Cause> = { ...state, pending: { kind: 'none' } };
			return answered(
				event.taken ? { ...idle, cycle, snapshot: { kind: 'set', value: snapshot } } : idle,
				waiting,
				context,
			);
		}
	}
}

function destroyed<Member, Cause>(state: Live<Member, Cause>): BrnCheckboxGroupStep<Member, Cause> {
	switch (state.pending.kind) {
		case 'none': {
			return stay({ kind: 'destroyed' });
		}
		case 'asked': {
			return {
				state: { kind: 'destroyed' },
				commands: state.pending.waiting.map((toggle) => ({ type: 'refuse-member', settle: toggle.settle })),
			};
		}
	}
}

function memberAdded<Member, Cause>(
	state: Live<Member, Cause>,
	member: Member,
	context: BrnCheckboxGroupContext<Member>,
): BrnCheckboxGroupStep<Member, Cause> {
	if (state.members.includes(member)) return stay(state);
	return {
		state: { ...state, members: [...state.members, member] },
		commands: context.disabled ? [{ type: 'notify-members-disabled', members: [member], disabled: true }] : [],
	};
}

function live<Member, Cause>(
	state: Live<Member, Cause>,
	event: BrnCheckboxGroupEvent<Member, Cause>,
	context: BrnCheckboxGroupContext<Member>,
): BrnCheckboxGroupStep<Member, Cause> {
	switch (event.type) {
		case 'member-added': {
			return memberAdded(state, event.member, context);
		}
		case 'member-removed': {
			if (!state.members.includes(event.member)) return stay(state);
			const members = state.members.filter((member) => member !== event.member);
			return stay({ ...state, members, focused: state.focused === event.member ? null : state.focused });
		}
		case 'member-focused':
		case 'member-blurred':
		case 'member-disabled-changed': {
			return brnCheckboxGroupFocusStep(state, event);
		}
		case 'child-toggled':
		case 'parent-toggled': {
			return toggled(state, event, context);
		}
		case 'change-settled': {
			return settled(state, event, context);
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
			return destroyed(state);
		}
	}
}

function refused<Member, Cause>(
	state: BrnCheckboxGroupState<Member, Cause>,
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
		case 'member-focused':
		case 'member-blurred':
		case 'member-disabled-changed':
		case 'destroyed': {
			return stay(state);
		}
	}
}

export function nextBrnCheckboxGroupState<Member, Cause>(
	state: BrnCheckboxGroupState<Member, Cause>,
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
