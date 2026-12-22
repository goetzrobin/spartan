import { brnCheckboxGroupFocusStep } from './brn-checkbox-group-focus';
import type {
	BrnCheckboxGroupChange,
	BrnCheckboxGroupContext,
	BrnCheckboxGroupEvent,
	BrnCheckboxGroupLast,
	BrnCheckboxGroupState,
	BrnCheckboxGroupStep,
	BrnCheckboxGroupToggle,
} from './brn-checkbox-group-model';
import { brnCheckboxGroupDisabledValues, brnCheckboxGroupParentChange } from './brn-checkbox-group-views';

type Live<Member, Cause> = Extract<BrnCheckboxGroupState<Member, Cause>, { readonly kind: 'live' }>;

interface LiveStep<Member, Cause> extends BrnCheckboxGroupStep<Member, Cause> {
	readonly state: Live<Member, Cause>;
}

function stay<Member, Cause>(state: BrnCheckboxGroupState<Member, Cause>): BrnCheckboxGroupStep<Member, Cause> {
	return { state, commands: [] };
}

function proposed<Member, Cause>(
	state: Live<Member, Cause>,
	change: BrnCheckboxGroupChange,
	toggle: BrnCheckboxGroupToggle<Cause>,
): LiveStep<Member, Cause> {
	const id = state.proposals + 1;
	return {
		state: { ...state, proposals: id, pending: { kind: 'asked', id, change, waiting: [] } },
		commands: [{ type: 'propose-change', id, value: change.proposed, cause: toggle.cause, settle: toggle.settle }],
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
	return proposed(state, { proposed: next, mixed: next, origin: { kind: 'child' } }, event);
}

function parentToggled<Member, Cause>(
	state: Live<Member, Cause>,
	event: Extract<BrnCheckboxGroupToggle<Cause>, { readonly type: 'parent-toggled' }>,
	context: BrnCheckboxGroupContext<Member>,
): LiveStep<Member, Cause> {
	const change = brnCheckboxGroupParentChange({
		value: context.value,
		allValues: context.allValues,
		disabled: brnCheckboxGroupDisabledValues(state.members.map((member) => context.facts(member))),
		last: state.last,
		forced: event.forced,
	});
	return proposed(state, change, event);
}

function remembered(id: number, change: BrnCheckboxGroupChange, allValues: readonly string[]): BrnCheckboxGroupLast {
	const mixed = change.mixed.length < allValues.length ? change.mixed : [];
	return { kind: 'changed', id, proposed: change.proposed, mixed, origin: change.origin, stored: { kind: 'unset' } };
}

function rendered<Member, Cause>(
	state: Live<Member, Cause>,
	id: number,
	context: BrnCheckboxGroupContext<Member>,
): BrnCheckboxGroupStep<Member, Cause> {
	switch (state.last.kind) {
		case 'none': {
			return stay(state);
		}
		case 'changed': {
			if (state.last.id !== id) return stay(state);
			switch (state.last.stored.kind) {
				case 'set': {
					return stay(state);
				}
				case 'unset': {
					return stay({ ...state, last: { ...state.last, stored: { kind: 'set', value: context.value } } });
				}
			}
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
			const { change, waiting } = state.pending;
			const idle: Live<Member, Cause> = { ...state, pending: { kind: 'none' } };
			switch (event.outcome) {
				case 'emitted':
				case 'failed': {
					const last = remembered(event.id, change, context.allValues);
					const after = answered({ ...idle, last }, waiting, context);
					return { state: after.state, commands: [{ type: 'await-render', id: event.id }, ...after.commands] };
				}
				case 'repeated':
				case 'equal':
				case 'refused':
				case 'destroyed': {
					return answered(idle, waiting, context);
				}
			}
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
		case 'change-rendered': {
			return rendered(state, event.id, context);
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
		case 'change-rendered':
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
