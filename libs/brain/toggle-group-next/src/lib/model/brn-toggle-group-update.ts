import type {
	BrnToggleGroupContext,
	BrnToggleGroupEvent,
	BrnToggleGroupResult,
	BrnToggleGroupState,
	BrnToggleGroupStep,
} from './brn-toggle-group-model';
import { brnToggleGroupIncludes, brnToggleGroupValueAfter } from './brn-toggle-group-views';

type Live<Member> = Extract<BrnToggleGroupState<Member>, { readonly kind: 'live' }>;

const IGNORED: BrnToggleGroupResult = { decision: 'ignored' };
const ACCEPTED: BrnToggleGroupResult = { decision: 'accepted' };
const BLOCKED: BrnToggleGroupResult = { decision: 'blocked' };
const PROPOSED: BrnToggleGroupResult = { decision: 'proposed' };

function itemToggled<Value, Cause, Member>(
	state: Live<Member>,
	event: Extract<BrnToggleGroupEvent<Value, Cause, Member>, { readonly type: 'item-toggled' }>,
	context: BrnToggleGroupContext<Value>,
): BrnToggleGroupStep<Value, Cause, Member> {
	const refused: BrnToggleGroupStep<Value, Cause, Member>['commands'] =
		event.settle === null ? [] : [{ type: 'settle-item', settle: event.settle }];
	if (brnToggleGroupIncludes(context.value, event.value, context.equal) === event.pressed) {
		return { state, commands: refused, result: IGNORED };
	}
	const value = brnToggleGroupValueAfter(context.value, event.value, event.pressed, state.multiple, context.equal);
	if (!state.nullable && value.length === 0) return { state, commands: refused, result: BLOCKED };
	return {
		state,
		commands: [{ type: 'propose-value', value, cause: event.cause, settle: event.settle }],
		result: PROPOSED,
	};
}

function memberAdded<Value, Cause, Member>(
	state: Live<Member>,
	member: Member,
	context: BrnToggleGroupContext<Value>,
): BrnToggleGroupStep<Value, Cause, Member> {
	if (state.members.includes(member)) return { state, commands: [], result: IGNORED };
	return {
		state: { ...state, members: [...state.members, member] },
		commands: context.disabled ? [{ type: 'notify-members-disabled', members: [member], disabled: true }] : [],
		result: ACCEPTED,
	};
}

function live<Value, Cause, Member>(
	state: Live<Member>,
	event: BrnToggleGroupEvent<Value, Cause, Member>,
	context: BrnToggleGroupContext<Value>,
): BrnToggleGroupStep<Value, Cause, Member> {
	switch (event.type) {
		case 'member-added': {
			return memberAdded(state, event.member, context);
		}
		case 'member-removed': {
			return state.members.includes(event.member)
				? {
						state: { ...state, members: state.members.filter((member) => member !== event.member) },
						commands: [],
						result: ACCEPTED,
					}
				: { state, commands: [], result: IGNORED };
		}
		case 'disabled-changed': {
			return state.members.length === 0
				? { state, commands: [], result: IGNORED }
				: {
						state,
						commands: [{ type: 'notify-members-disabled', members: state.members, disabled: event.disabled }],
						result: ACCEPTED,
					};
		}
		case 'multiple-input-changed': {
			return state.multiple === event.multiple
				? { state, commands: [], result: IGNORED }
				: { state: { ...state, multiple: event.multiple }, commands: [], result: ACCEPTED };
		}
		case 'nullable-input-changed': {
			return state.nullable === event.nullable
				? { state, commands: [], result: IGNORED }
				: { state: { ...state, nullable: event.nullable }, commands: [], result: ACCEPTED };
		}
		case 'item-toggled': {
			return itemToggled(state, event, context);
		}
		case 'valueless-item-added': {
			return state.warned || !context.valueInitialised
				? { state, commands: [], result: IGNORED }
				: { state: { ...state, warned: true }, commands: [{ type: 'warn-valueless-item' }], result: ACCEPTED };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}

export function nextBrnToggleGroupState<Value, Cause, Member>(
	state: BrnToggleGroupState<Member>,
	event: BrnToggleGroupEvent<Value, Cause, Member>,
	context: BrnToggleGroupContext<Value>,
): BrnToggleGroupStep<Value, Cause, Member> {
	switch (state.kind) {
		case 'destroyed': {
			return event.type === 'item-toggled' && event.settle !== null
				? { state, commands: [{ type: 'settle-item', settle: event.settle }], result: IGNORED }
				: { state, commands: [], result: IGNORED };
		}
		case 'live': {
			return live(state, event, context);
		}
	}
}
