import type { BrnTooltipTriggerState } from './brn-tooltip-trigger-model';

export function brnTooltipTriggerCovered<Target>(state: BrnTooltipTriggerState<Target>): boolean {
	switch (state.pointer.kind) {
		case 'arriving-covered':
		case 'covered': {
			return true;
		}
		case 'away':
		case 'over': {
			return false;
		}
	}
}

export function brnTooltipTriggerLeftTo<Target>(state: BrnTooltipTriggerState<Target>): Target | null {
	switch (state.focus.kind) {
		case 'blurred': {
			return state.focus.to;
		}
		case 'window-blurred':
		case 'focused': {
			return null;
		}
	}
}

export function brnTooltipTriggerOverflowing<Target>(state: BrnTooltipTriggerState<Target>): boolean {
	switch (state.overflow.kind) {
		case 'unmeasured': {
			return false;
		}
		case 'measured': {
			return state.overflow.overflowing;
		}
	}
}

export function brnTooltipTriggerText<Target>(state: BrnTooltipTriggerState<Target>): string | undefined {
	switch (state.text.kind) {
		case 'unread': {
			return undefined;
		}
		case 'read': {
			return state.text.text === '' ? undefined : state.text.text;
		}
	}
}

export function brnTooltipTriggerKeepsFocus<Target>(state: BrnTooltipTriggerState<Target>): boolean {
	switch (state.focus.kind) {
		case 'focused': {
			return state.focus.shows;
		}
		case 'blurred':
		case 'window-blurred': {
			return false;
		}
	}
}
