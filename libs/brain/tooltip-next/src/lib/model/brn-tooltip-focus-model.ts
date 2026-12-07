export type BrnTooltipFocusState<Trigger> = { kind: 'not-kept' } | { kind: 'kept'; trigger: Trigger };

export type BrnTooltipFocusEvent<Trigger> =
	{ type: 'focus-entered'; trigger: Trigger } | { type: 'focus-left'; trigger: Trigger } | { type: 'tooltip-closed' };

export function brnTooltipNotKept<Trigger>(): BrnTooltipFocusState<Trigger> {
	return { kind: 'not-kept' };
}

function focusLeft<Trigger>(state: BrnTooltipFocusState<Trigger>, trigger: Trigger): BrnTooltipFocusState<Trigger> {
	switch (state.kind) {
		case 'not-kept': {
			return state;
		}
		case 'kept': {
			return state.trigger === trigger ? { kind: 'not-kept' } : state;
		}
	}
}

export function nextBrnTooltipFocusState<Trigger>(
	state: BrnTooltipFocusState<Trigger>,
	event: BrnTooltipFocusEvent<Trigger>,
): BrnTooltipFocusState<Trigger> {
	switch (event.type) {
		case 'focus-entered': {
			return { kind: 'kept', trigger: event.trigger };
		}
		case 'focus-left': {
			return focusLeft(state, event.trigger);
		}
		case 'tooltip-closed': {
			return { kind: 'not-kept' };
		}
	}
}

export function brnTooltipKeptBy<Trigger>(state: BrnTooltipFocusState<Trigger>, active: Trigger | null): boolean {
	switch (state.kind) {
		case 'not-kept': {
			return false;
		}
		case 'kept': {
			return active !== null && state.trigger === active;
		}
	}
}
