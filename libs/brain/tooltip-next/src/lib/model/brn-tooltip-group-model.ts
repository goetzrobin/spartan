export type BrnTooltipGroupState = { kind: 'cold' } | { kind: 'warm' };

export type BrnTooltipGroupEvent =
	{ type: 'member-opened' } | { type: 'member-closed'; timeout: number } | { type: 'warm-window-elapsed' };

export type BrnTooltipGroupCommand =
	{ type: 'start-timer'; timer: 'warm-window'; ms: number } | { type: 'cancel-timer'; timer: 'warm-window' };

export interface BrnTooltipGroupStep {
	state: BrnTooltipGroupState;
	commands: readonly BrnTooltipGroupCommand[];
}

export const BRN_TOOLTIP_GROUP_COLD: BrnTooltipGroupState = { kind: 'cold' };

const cancelWindow: BrnTooltipGroupCommand = { type: 'cancel-timer', timer: 'warm-window' };

function cool(state: BrnTooltipGroupState): BrnTooltipGroupStep {
	switch (state.kind) {
		case 'cold': {
			return { state, commands: [] };
		}
		case 'warm': {
			return { state: BRN_TOOLTIP_GROUP_COLD, commands: [cancelWindow] };
		}
	}
}

function memberClosed(state: BrnTooltipGroupState, timeout: number): BrnTooltipGroupStep {
	if (timeout <= 0) return cool(state);
	return { state: { kind: 'warm' }, commands: [{ type: 'start-timer', timer: 'warm-window', ms: timeout }] };
}

export function nextBrnTooltipGroupState(
	state: BrnTooltipGroupState,
	event: BrnTooltipGroupEvent,
): BrnTooltipGroupStep {
	switch (event.type) {
		case 'member-opened': {
			return cool(state);
		}
		case 'member-closed': {
			return memberClosed(state, event.timeout);
		}
		case 'warm-window-elapsed': {
			return { state: BRN_TOOLTIP_GROUP_COLD, commands: [] };
		}
	}
}

export function brnTooltipGroupWarm(state: BrnTooltipGroupState, memberOpen: boolean): boolean {
	if (memberOpen) return true;
	switch (state.kind) {
		case 'cold': {
			return false;
		}
		case 'warm': {
			return true;
		}
	}
}
